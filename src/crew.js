import { createProviderFromModel, createOmega, defineWorkflow, inputStep, agentStep, outputStep, AgentWorkflowRunner } from '@future-agi/omega-core';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Formats findings for the Inspector agent prompt.
 * @param {Array<Object>} findings
 * @returns {string}
 */
export function formatFindingsForInspector(findings = []) {
  if (!Array.isArray(findings) || findings.length === 0) {
    return 'No findings recorded.';
  }
  return findings.map((f, i) => {
    const type = f.checker || 'unknown';
    if (type === 'dependencies') {
      const name = f.name || f.packageName || `dep-${i}`;
      if (f.error) {
        return `Finding ${i + 1} [dependencies] ${name}: error fetching latest version (${f.message || 'unknown error'})`;
      }
      return `Finding ${i + 1} [dependencies] ${name}: outdated current=${f.currentVersion} latest=${f.latestVersion} (${f.type || 'dependency'})`;
    } else if (type === 'readme') {
      const name = f.scriptName || `script-${i}`;
      return `Finding ${i + 1} [readme] script "${name}": ${f.message || 'Script is not mentioned in the README'}`;
    } else {
      const name = f.name || f.scriptName || f.packageName || `finding-${i}`;
      const detail = f.message || JSON.stringify(f);
      return `Finding ${i + 1} [${type}] ${name}: ${detail}`;
    }
  }).join('\n');
}

/**
 * Formats review input combining raw findings and inspector text.
 * @param {Array<Object>} findings
 * @param {string} inspectorText
 * @returns {string}
 */
export function formatReviewInput(findings = [], inspectorText = '') {
  const rawFormatted = formatFindingsForInspector(findings);
  return `=== Raw Findings ===\n${rawFormatted}\n\n=== Inspector Explanations ===\n${inspectorText}`;
}

/**
 * Creates the Omega crew workflow, providers, and agents.
 * @param {Object} [options={}]
 * @returns {Object}
 */
export function createCrewApp() {
  const provider = createProviderFromModel('ollama:qwen2.5:3b');
  const modelId = provider.id;

  const inspector = {
    id: 'inspector',
    name: 'Inspector',
    instructions: 'You are an inspector agent. Explain each finding in one plain sentence. Invent nothing new.',
    model: modelId,
    tools: []
  };

  const reviewer = {
    id: 'reviewer',
    name: 'Reviewer',
    instructions: 'You are a reviewer agent. Review the inspector explanations against the raw findings and mark each supported or unsupported.',
    model: modelId,
    tools: []
  };

  const workflow = defineWorkflow({
    id: 'crew-workflow',
    name: 'NightWatch Crew Workflow',
    steps: [
      inputStep('input'),
      agentStep('inspector', inspector, {
        inline: true,
        inputFrom: 'input'
      }),
      agentStep('reviewer', reviewer, {
        inline: true,
        inputFrom: 'inspector'
      }),
      outputStep('final', {
        inputFrom: 'reviewer'
      })
    ]
  });

  const app = createOmega({
    providers: [provider],
    agents: [inspector, reviewer]
  });

  return { app, provider, inspector, reviewer, workflow };
}

/**
 * Starts a crew run.
 * @param {Object} passResult
 * @param {string} checkpointFile
 * @returns {Promise<Object>}
 */
export async function startCrew(passResult, checkpointFile = path.join('runs', 'crew-checkpoint.json')) {
  const { app, workflow } = createCrewApp();

  const savedCheckpoints = [];
  const onEvent = (event) => {
    if (event && event.type === 'checkpointed') {
      savedCheckpoints.push(event);
      const resolvedPath = path.resolve(checkpointFile);
      const dir = path.dirname(resolvedPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const tmpPath = resolvedPath + '.' + Date.now() + '.tmp';
      const checkpointData = {
        state: {
          input: passResult,
          checkpoint: event.checkpoint || event
        }
      };
      fs.writeFileSync(tmpPath, JSON.stringify(checkpointData, null, 2), 'utf8');
      fs.renameSync(tmpPath, resolvedPath);
    }
  };

  const inspectorAgent = app.getAgent('inspector');
  const reviewerAgent = app.getAgent('reviewer');

  const runner = new AgentWorkflowRunner({
    runtime: app.runtime,
    agents: [inspectorAgent, reviewerAgent],
    onEvent
  });

  const result = await runner.run(workflow.workflow, { input: passResult });
  return result;
}

/**
 * Resumes a crew run from a checkpoint file.
 * @param {string} checkpointFile
 * @returns {Promise<Object>}
 */
export async function resumeCrew(checkpointFile = path.join('runs', 'crew-checkpoint.json')) {
  const resolvedPath = path.resolve(checkpointFile);
  if (!fs.existsSync(resolvedPath)) {
    throw new Error(`Checkpoint file not found: ${checkpointFile}`);
  }

  const raw = fs.readFileSync(resolvedPath, 'utf8');
  const data = JSON.parse(raw);
  const input = data.state && data.state.input;
  const checkpoint = data.state && data.state.checkpoint;

  const { app, workflow } = createCrewApp();

  const savedCheckpoints = [];
  const onEvent = (event) => {
    if (event && event.type === 'checkpointed') {
      savedCheckpoints.push(event);
      const tmpPath = resolvedPath + '.' + Date.now() + '.tmp';
      const checkpointData = {
        state: {
          input,
          checkpoint: event.checkpoint || event
        }
      };
      fs.writeFileSync(tmpPath, JSON.stringify(checkpointData, null, 2), 'utf8');
      fs.renameSync(tmpPath, resolvedPath);
    }
  };

  const inspectorAgent = app.getAgent('inspector');
  const reviewerAgent = app.getAgent('reviewer');

  const runner = new AgentWorkflowRunner({
    runtime: app.runtime,
    agents: [inspectorAgent, reviewerAgent],
    onEvent
  });

  const result = await runner.resume(workflow.workflow, { input }, { checkpoint });
  return result;
}

export default { formatFindingsForInspector, formatReviewInput, createCrewApp, startCrew, resumeCrew };
