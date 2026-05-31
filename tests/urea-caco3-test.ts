import { calculateUreaHydrolysis, calculateCaCO3Precipitation, calculatePhInhibitionFactor } from '../src/utils/simulationModel';

console.log('\n' + '='.repeat(60));
console.log('TEST 2: 尿素浓度从0.1到1M变化时碳酸钙产率验证');
console.log('='.repeat(60));

const testConcentrations = [0.1, 0.2, 0.4, 0.6, 0.8, 1.0];
const bacteriaDensity = 1e8;
const ureaseActivity = 0.5;
const pH = 8.0;
const dt = 60;

const results: {
  concentration: number;
  hydrolyzedUrea: number;
  caco3Mass: number;
  ratio: number;
  linearity: number;
}[] = [];

console.log('\n测试点结果:');
console.log('-'.repeat(60));
console.log('  尿素浓度 | 水解量(mol) | CaCO₃质量(g) | 产率比');
console.log('-'.repeat(60));

for (const conc of testConcentrations) {
  const hydrolyzed = calculateUreaHydrolysis(conc, bacteriaDensity, ureaseActivity, pH, dt);
  const caco3 = calculateCaCO3Precipitation(hydrolyzed, 0.85, 60.06, 100.09, 0.3);
  const ratio = conc > 0 ? caco3 / conc : 0;

  results.push({
    concentration: conc,
    hydrolyzedUrea: hydrolyzed,
    caco3Mass: caco3,
    ratio: ratio,
    linearity: 0,
  });
}

const baseRatio = results[0].ratio;
for (const r of results) {
  r.linearity = r.ratio / baseRatio;
  const status = r.linearity >= 0.85 && r.linearity <= 1.15 ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m';
  console.log(
    `  ${r.concentration.toFixed(1)}M     | ${r.hydrolyzedUrea.toExponential(3).padEnd(10)} | ${r.caco3Mass.toFixed(4).padEnd(11)} | ${(r.linearity * 100).toFixed(1)}% ${status}`
  );
}

console.log('\n' + '='.repeat(60));
console.log('线性关系断言验证:');
console.log('='.repeat(60));

interface Assertion {
  passed: boolean;
  message: string;
  actual?: number;
  expected?: number;
}

const assertions: Assertion[] = [];

const ratios = results.map((r) => r.ratio);
const avgRatio = ratios.reduce((a, b) => a + b, 0) / ratios.length;
const maxRatio = Math.max(...ratios);
const minRatio = Math.min(...ratios);
const cv = (maxRatio - minRatio) / avgRatio;

assertions.push({
  passed: cv <= 0.3,
  message: `产率变异系数 ≤ 30% (实际: ${(cv * 100).toFixed(1)}%)`,
});

const firstCaco3 = results[0].caco3Mass;
const lastCaco3 = results[results.length - 1].caco3Mass;
const concentrationRatio = results[results.length - 1].concentration / results[0].concentration;
const caco3Ratio = lastCaco3 / firstCaco3;

assertions.push({
  passed: caco3Ratio >= concentrationRatio * 0.5 && caco3Ratio <= concentrationRatio * 1.5,
  message: `1M浓度产率约为0.1M的${concentrationRatio}倍 (实际: ${caco3Ratio.toFixed(1)}倍)`,
  actual: caco3Ratio,
  expected: concentrationRatio,
});

const caco3Values = results.map((r) => r.caco3Mass);
const concentrationValues = results.map((r) => r.concentration);
let monotonic = true;
for (let i = 1; i < caco3Values.length; i++) {
  if (caco3Values[i] <= caco3Values[i - 1]) {
    monotonic = false;
    break;
  }
}

assertions.push({
  passed: monotonic,
  message: `碳酸钙产率随尿素浓度单调递增`,
});

const highConcIncrease = results[results.length - 1].caco3Mass - results[0].caco3Mass;
assertions.push({
  passed: highConcIncrease > 0,
  message: `高浓度产率显著高于低浓度 (增量: ${highConcIncrease.toFixed(4)}g)`,
});

const failedCases: string[] = [];
let passedCount = 0;
let failedCount = 0;

for (const assertion of assertions) {
  if (assertion.passed) {
    passedCount++;
    console.log(`  \x1b[32m✓ ${assertion.message}\x1b[0m`);
  } else {
    failedCount++;
    console.log(`  \x1b[31m✗ ${assertion.message}\x1b[0m`);
    if (assertion.expected !== undefined) {
      failedCases.push(
        `  ${assertion.message}: 预期≈${assertion.expected.toFixed(2)}, 实际=${assertion.actual?.toFixed(2)}`
      );
    } else {
      failedCases.push(`  ${assertion.message}`);
    }
  }
}

console.log('\n' + '='.repeat(60));
console.log(`测试总结: ${passedCount}/${passedCount + failedCount} 断言通过`);

if (failedCases.length > 0) {
  console.log('\n\x1b[33m失败用例明细:\x1b[0m');
  for (const failed of failedCases) {
    console.log(failed);
  }
}

if (failedCount === 0) {
  console.log('\n\x1b[32m✓ 所有测试通过!\x1b[0m');
} else {
  console.log('\n\x1b[31m✗ 部分测试失败!\x1b[0m');
}

console.log('='.repeat(60));

const allPassed = failedCount === 0;
export { allPassed };
