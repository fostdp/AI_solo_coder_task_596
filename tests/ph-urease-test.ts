import { calculatePhInhibitionFactor } from '../src/utils/simulationModel';

interface TestResult {
  passed: boolean;
  message: string;
  expected?: number;
  actual?: number;
}

interface pHTestPoint {
  pH: number;
  expectedActivity: number;
}

console.log('='.repeat(60));
console.log('TEST 1: pH从7到11变化时脲酶活性验证');
console.log('='.repeat(60));

const testPoints: pHTestPoint[] = [
  { pH: 7.0, expectedActivity: 0.8 },
  { pH: 7.5, expectedActivity: 0.95 },
  { pH: 8.0, expectedActivity: 1.0 },
  { pH: 8.5, expectedActivity: 0.95 },
  { pH: 9.0, expectedActivity: 0.8 },
  { pH: 9.5, expectedActivity: 0.6 },
  { pH: 10.0, expectedActivity: 0.368 },
  { pH: 10.5, expectedActivity: 0.12 },
  { pH: 11.0, expectedActivity: 0.02 },
];

const results: { pH: number; activity: number; passed: boolean; diff: string }[] = [];
let allPassed = true;
const failedCases: string[] = [];

let maxActivity = 0;
let maxActivityPH = 0;
const activityValues: { pH: number; activity: number }[] = [];

for (const point of testPoints) {
  const actualActivity = calculatePhInhibitionFactor(point.pH);
  activityValues.push({ pH: point.pH, activity: actualActivity });

  if (actualActivity > maxActivity) {
    maxActivity = actualActivity;
    maxActivityPH = point.pH;
  }

  const tolerance = 0.15;
  const diff = Math.abs(actualActivity - point.expectedActivity);
  const passed = diff <= tolerance;

  if (!passed) {
    allPassed = false;
    failedCases.push(
      `  pH=${point.pH}: 预期≈${point.expectedActivity.toFixed(3)}, 实际=${actualActivity.toFixed(3)}, 偏差=${diff.toFixed(3)}`
    );
  }

  results.push({
    pH: point.pH,
    activity: actualActivity,
    passed,
    diff: passed ? '✓' : `✗ (${diff.toFixed(3)})`,
  });
}

console.log('\n测试点结果:');
console.log('-'.repeat(60));
console.log('  pH   | 活性值   | 结果');
console.log('-'.repeat(60));
for (const r of results) {
  const status = r.passed ? '\x1b[32m✓ PASS\x1b[0m' : '\x1b[31m✗ FAIL\x1b[0m';
  console.log(`  ${r.pH.toFixed(1)}  | ${r.activity.toFixed(4).padEnd(8)} | ${status}`);
}

console.log('\n' + '='.repeat(60));
console.log('断言验证:');
console.log('='.repeat(60));

const assertions: TestResult[] = [];

assertions.push({
  passed: maxActivityPH >= 7.5 && maxActivityPH <= 8.5,
  message: `脲酶活性峰值出现在pH=7.5~8.5范围内`,
  actual: maxActivityPH,
});

const activityAt9 = activityValues.find((v) => v.pH === 9.0)?.activity || 0;
const activityAt10 = activityValues.find((v) => v.pH === 10.0)?.activity || 0;
const activityAt11 = activityValues.find((v) => v.pH === 11.0)?.activity || 0;

assertions.push({
  passed: activityAt10 < activityAt9,
  message: `pH=10时活性 < pH=9时活性 (${activityAt10.toFixed(3)} < ${activityAt9.toFixed(3)})`,
});

assertions.push({
  passed: activityAt11 < activityAt10,
  message: `pH=11时活性 < pH=10时活性 (${activityAt11.toFixed(3)} < ${activityAt10.toFixed(3)})`,
});

assertions.push({
  passed: activityAt10 < 0.5,
  message: `pH=10时活性 < 0.5 (抑制开始显著)`,
  actual: activityAt10,
  expected: 0.5,
});

assertions.push({
  passed: activityAt11 < 0.1,
  message: `pH=11时活性 < 0.1 (强抑制)`,
  actual: activityAt11,
  expected: 0.1,
});

let assertionPassed = 0;
let assertionFailed = 0;

for (const assertion of assertions) {
  if (assertion.passed) {
    assertionPassed++;
    console.log(`  \x1b[32m✓ ${assertion.message}\x1b[0m`);
  } else {
    assertionFailed++;
    console.log(`  \x1b[31m✗ ${assertion.message}\x1b[0m`);
    if (assertion.expected !== undefined) {
      console.log(`     预期: ${assertion.expected}, 实际: ${assertion.actual?.toFixed(4)}`);
    }
  }
}

console.log('\n' + '='.repeat(60));
console.log(`测试总结: ${assertionPassed}/${assertionPassed + assertionFailed} 断言通过`);

if (failedCases.length > 0) {
  console.log('\n\x1b[33m失败用例明细:\x1b[0m');
  for (const failed of failedCases) {
    console.log(failed);
  }
}

if (allPassed && assertionFailed === 0) {
  console.log('\n\x1b[32m✓ 所有测试通过!\x1b[0m');
} else {
  console.log('\n\x1b[31m✗ 部分测试失败!\x1b[0m');
}

console.log('='.repeat(60));

export { allPassed };
