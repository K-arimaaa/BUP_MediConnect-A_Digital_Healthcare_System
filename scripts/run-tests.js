import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function findPython() {
  const candidates = [
    'python',
    'python3',
    'py',
    'C:\\Program Files\\PostgreSQL\\18\\pgAdmin 4\\python\\python.exe',
    'C:\\Program Files\\PostgreSQL\\17\\pgAdmin 4\\python\\python.exe',
    'C:\\Program Files\\PostgreSQL\\16\\pgAdmin 4\\python\\python.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Programs\\Python\\Python313\\python.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Programs\\Python\\Python312\\python.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Programs\\Python\\Python311\\python.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Programs\\Python\\Python310\\python.exe'),
  ];

  for (const cmd of candidates) {
    if (cmd.includes('\\') && !fs.existsSync(cmd)) {
      continue;
    }
    const res = spawnSync(cmd, ['--version'], { encoding: 'utf-8', shell: false });
    if (res.status === 0) {
      return cmd;
    }
  }
  return 'python';
}

function runStage(title, cmd, args, cwd) {
  console.log('\n' + '='.repeat(80));
  console.log(` 🚀 RUNNING: ${title}`);
  console.log('='.repeat(80));

  const start = Date.now();
  const isBatch = cmd.toLowerCase().endsWith('.cmd') || cmd.toLowerCase() === 'npm';
  const res = spawnSync(cmd, args, {
    cwd: cwd || ROOT,
    stdio: 'inherit',
    shell: isBatch,
  });
  const duration = ((Date.now() - start) / 1000).toFixed(2);

  if (res.status === 0) {
    console.log(`\n ✅ [PASSED] ${title} (${duration}s)`);
    return true;
  } else {
    console.log(`\n ❌ [FAILED] ${title} (${duration}s, exit code: ${res.status})`);
    return false;
  }
}

async function main() {
  console.log('\n================================================================================');
  console.log('       BUP MediConnect - Unified Fullstack Automated Test Suite');
  console.log('================================================================================');

  const pythonBin = findPython();
  console.log(` [INFO] Python Interpreter : ${pythonBin}`);
  console.log(` [INFO] Node.js Runtime     : ${process.version}`);
  console.log(` [INFO] Project Directory  : ${ROOT}`);

  const results = [];

  // Stage 1: Backend Unit, Security & RBAC Tests
  const backendOk = runStage(
    'Backend Unit, Security & RBAC Tests',
    pythonBin,
    ['-m', 'unittest', 'discover', '-s', 'BUP_MediConnect Backend/tests', '-p', 'test_*.py', '-v'],
    ROOT
  );
  results.push({ name: 'Backend Unit, Security & RBAC Tests', ok: backendOk });

  // Stage 2: Backend E2E System Workflow Test
  const e2eOk = runStage(
    'End-to-End Clinical & Pharmacy Workflow',
    pythonBin,
    ['BUP_MediConnect Backend/tests/e2e/test_full_healthcare_workflow.py', '-v'],
    ROOT
  );
  results.push({ name: 'End-to-End Clinical & Pharmacy Flow', ok: e2eOk });

  // Stage 3: Frontend Vitest Component Suite
  const frontendOk = runStage(
    'Frontend Vitest & React Component Tests',
    'npm',
    ['test'],
    path.join(ROOT, 'BUP_MediConnect Frontend')
  );
  results.push({ name: 'Frontend Vitest UI Tests', ok: frontendOk });

  // Summary Report
  console.log('\n================================================================================');
  console.log('                             TEST EXECUTION SUMMARY');
  console.log('================================================================================');

  let allPassed = true;
  for (const r of results) {
    const icon = r.ok ? '✅ PASS' : '❌ FAIL';
    console.log(` ${icon}  |  ${r.name}`);
    if (!r.ok) allPassed = false;
  }

  console.log('================================================================================');
  if (allPassed) {
    console.log(' 🎉 ALL TEST SUITES PASSED SUCCESSFULLY!\n');
    process.exit(0);
  } else {
    console.log(' ⚠️  ONE OR MORE TEST SUITES FAILED.\n');
    process.exit(1);
  }
}

main();
