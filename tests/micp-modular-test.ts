import {
  calculatePhInhibitionFactor,
  getUreaseState,
  defaultUreaseParams,
} from '../src/models/ureaseKinetics';

import {
  calculatePHChange,
  calculateHydrolysisReaction,
  getHydrolysisEfficiency,
  defaultHydrolysisParams,
} from '../src/models/ureaHydrolysis';

import {
  calculateSupersaturation,
  determinePrecipitationMode,
  calculatePrecipitationStep,
  formatModeName,
  getModeColor,
  defaultPrecipitationParams,
} from '../src/models/caco3Precipitation';

import {
  runMICPStep,
  runFullSimulation,
  createInitialMICPState,
  defaultMICPParams,
} from '../src/models/micpModel';

interface TestResult {
  name: string;
  passed: boolean;
  actual?: any;
  expected?: any;
  tolerance?: number;
}

const assertNear = (actual: number, expected: number, tolerance: number, testName: string): TestResult => {
  const passed = Math.abs(actual - expected) <= tolerance;
  return { name: testName, passed, actual, expected, tolerance };
};

const assertGreater = (actual: number, expected: number, testName: string): TestResult => {
  const passed = actual > expected;
  return { name: testName, passed, actual, expected };
};

const assertLess = (actual: number, expected: number, testName: string): TestResult => {
  const passed = actual < expected;
  return { name: testName, passed, actual, expected };
};

const assertEqual = (actual: any, expected: any, testName: string): TestResult => {
  const passed = actual === expected;
  return { name: testName, passed, actual, expected };
};

const runTests = () => {
  const results: TestResult[] = [];

  console.log('='.repeat(70));
  console.log('MICP模块化模型测试套件');
  console.log('='.repeat(70));

  console.log('\n--- 模块1: 脲酶动力学测试 ---');
  const params = defaultUreaseParams;
  
  results.push(assertNear(
    calculatePhInhibitionFactor(params.optimalPH, params),
    1.0,
    0.01,
    '最优pH下抑制因子应为1.0'
  ));

  results.push(assertLess(
    calculatePhInhibitionFactor(10, params),
    0.5,
    'pH=10时抑制因子应<0.5'
  ));

  results.push(assertLess(
    calculatePhInhibitionFactor(11, params),
    0.1,
    'pH=11时抑制因子应<0.1'
  ));

  const ureaseState1 = getUreaseState(1.0, 1e8, 7.5, params);
  results.push(assertGreater(
    ureaseState1.currentActivity,
    0.8,
    'pH=7.5时脲酶活性应>0.8'
  ));

  const ureaseState2 = getUreaseState(1.0, 1e8, 10.5, params);
  results.push(assertLess(
    ureaseState2.currentActivity,
    0.1,
    'pH=10.5时脲酶活性应<0.1'
  ));

  console.log('\n--- 模块2: 尿素水解测试 ---');
  const hydrolysisParams = defaultHydrolysisParams;
  
  const phChange = calculatePHChange(0.1, 7.0, hydrolysisParams);
  results.push(assertGreater(
    phChange,
    7.0,
    '水解后pH应升高'
  ));
  results.push(assertLess(
    phChange,
    hydrolysisParams.maxPH + 0.1,
    'pH不应超过maxPH'
  ));

  const hydrolysisResult = calculateHydrolysisReaction(
    1.0,
    7.0,
    0.001,
    10,
    hydrolysisParams
  );
  results.push(assertLess(
    hydrolysisResult.newUrea,
    1.0,
    '水解后尿素浓度应降低'
  ));
  results.push(assertGreater(
    hydrolysisResult.newPH,
    7.0,
    '水解后pH应升高'
  ));

  const efficiency7 = getHydrolysisEfficiency(7.0, hydrolysisParams);
  const efficiency9 = getHydrolysisEfficiency(9.0, hydrolysisParams);
  results.push(assertGreater(
    efficiency9,
    efficiency7,
    'pH=9时水解效率应高于pH=7'
  ));

  console.log('\n--- 模块3: 碳酸钙沉淀测试 ---');
  const precipParams = defaultPrecipitationParams;

  const lowSaturation = calculateSupersaturation(0.001, 0.001, precipParams);
  results.push(assertNear(
    lowSaturation,
    1.0,
    0.1,
    '低浓度下过饱和度应接近1'
  ));

  const highSaturation = calculateSupersaturation(0.1, 0.1, precipParams);
  results.push(assertGreater(
    highSaturation,
    10,
    '高浓度下过饱和度应>10'
  ));

  results.push(assertEqual(
    determinePrecipitationMode(0.5, precipParams),
    'equilibrium',
    'S<1时应为平衡模式'
  ));
  results.push(assertEqual(
    determinePrecipitationMode(3, precipParams),
    'nucleation',
    '成核阈值<S<生长阈值时应为成核模式'
  ));
  results.push(assertEqual(
    determinePrecipitationMode(15, precipParams),
    'growth',
    'S>生长阈值时应为生长模式'
  ));

  const precipResult1 = calculatePrecipitationStep({
    hydrolyzedUrea: 0.01,
    existingCaco3: 0,
    dissolvedCarbonate: 0.01,
    dissolvedCalcium: 0.035,
    elapsedTime: 1,
    lastNucleationTime: 0,
  }, 1, precipParams);
  results.push(assertGreater(
    precipResult1.precipitatedMass,
    0,
    '有水解时应产生沉淀'
  ));
  results.push(assertEqual(
    precipResult1.mode,
    'nucleation',
    '初期中等饱和度应为成核模式'
  ));

  const precipResult2 = calculatePrecipitationStep({
    hydrolyzedUrea: 0.01,
    existingCaco3: 0,
    dissolvedCarbonate: 0.1,
    dissolvedCalcium: 0.1,
    elapsedTime: 10,
    lastNucleationTime: 0,
  }, 1, precipParams);
  results.push(assertEqual(
    precipResult2.mode,
    'growth',
    '高饱和度应为生长模式'
  ));
  results.push(assertGreater(
    precipResult2.nucleationProgress,
    0.99,
    '生长模式下成核进度应完成'
  ));

  results.push(assertEqual(
    formatModeName('nucleation'),
    '成核期',
    '模式名称格式化正确'
  ));
  results.push(assertEqual(
    getModeColor('growth'),
    '#22c55e',
    '生长模式颜色正确'
  ));

  console.log('\n--- 模块4: MICP主模型整合测试 ---');
  const micpParams = defaultMICPParams;
  
  const initialState = createInitialMICPState(0.5, 1e8, 7.5);
  results.push(assertNear(
    initialState.cementationDegree,
    0,
    0.01,
    '初始胶结程度应为0'
  ));
  results.push(assertNear(
    initialState.permeabilityRatio,
    1,
    0.01,
    '初始渗透率应为1'
  ));
  results.push(assertEqual(
    initialState.precipitationMode,
    'equilibrium',
    '初始模式应为平衡'
  ));

  let micpState = createInitialMICPState(1.0, 1e8, 7.5);
  let hasNucleation = false;
  let hasGrowth = false;

  for (let i = 0; i < 100; i++) {
    const result = runMICPStep(micpState, 1, micpParams);
    micpState = result.state;
    if (result.precipitationMode === 'nucleation') hasNucleation = true;
    if (result.precipitationMode === 'growth') hasGrowth = true;
  }

  results.push(assertGreater(
    micpState.calciumCarbonateMass,
    0,
    '模拟后应产生碳酸钙沉淀'
  ));
  results.push(assertGreater(
    micpState.cementationDegree,
    0,
    '模拟后胶结程度应>0'
  ));
  results.push(assertLess(
    micpState.permeabilityRatio,
    1,
    '模拟后渗透率应<1'
  ));
  results.push(assertGreater(
    micpState.pH,
    7.5,
    '模拟后pH应升高'
  ));

  console.log('\n--- 模块5: 完整模拟测试 ---');
  const summary1 = runFullSimulation(0.5, 1e8, 7.5, 60, 1, micpParams);
  const summary2 = runFullSimulation(1.0, 1e8, 7.5, 60, 1, micpParams);

  results.push(assertGreater(
    summary2.totalPrecipitated,
    summary1.totalPrecipitated,
    '高初始尿素浓度应产生更多沉淀'
  ));
  results.push(assertGreater(
    summary2.finalCementation,
    summary1.finalCementation,
    '高初始尿素浓度应获得更高胶结程度'
  ));

  const summaryLowBacteria = runFullSimulation(1.0, 1e7, 7.5, 60, 1, micpParams);
  const summaryHighBacteria = runFullSimulation(1.0, 1e9, 7.5, 60, 1, micpParams);

  results.push(assertGreater(
    summaryHighBacteria.totalPrecipitated,
    summaryLowBacteria.totalPrecipitated,
    '高菌密度应产生更多沉淀'
  ));

  results.push(assertGreater(
    summary1.averageSupersaturation,
    1,
    '平均过饱和度应>1'
  ));

  results.push(assertEqual(
    typeof summary1.dominantMode,
    'string',
    '应返回主导模式'
  ));

  console.log('\n--- 模块6: 边界条件测试 ---');
  const zeroUreaState = createInitialMICPState(0, 1e8, 7.5);
  const zeroUreaResult = runMICPStep(zeroUreaState, 1, micpParams);
  results.push(assertNear(
    zeroUreaResult.state.calciumCarbonateMass,
    0,
    0.001,
    '零尿素时不应产生沉淀'
  ));
  results.push(assertNear(
    zeroUreaResult.hydrolysisRate,
    0,
    0.001,
    '零尿素时水解速率应为0'
  ));

  const lowPHResult = runMICPStep(
    createInitialMICPState(1.0, 1e8, 11.0),
    1,
    micpParams
  );
  results.push(assertLess(
    lowPHResult.ureaseActivity,
    0.1,
    '高pH下脲酶活性应被显著抑制'
  ));

  console.log('\n' + '='.repeat(70));
  const passedCount = results.filter(r => r.passed).length;
  const totalCount = results.length;
  const failedTests = results.filter(r => !r.passed);

  console.log(`测试结果: ${passedCount}/${totalCount} 通过`);
  
  if (failedTests.length > 0) {
    console.log('\n失败的测试:');
    failedTests.forEach((test, i) => {
      console.log(`  ${i + 1}. ${test.name}`);
      console.log(`     实际值: ${JSON.stringify(test.actual)}`);
      console.log(`     期望值: ${JSON.stringify(test.expected)}`);
      if (test.tolerance !== undefined) {
        console.log(`     容差: ±${test.tolerance}`);
      }
    });
  } else {
    console.log('\n✓ 所有测试通过!');
  }
  console.log('='.repeat(70));

  return failedTests.length === 0;
};

runTests();
