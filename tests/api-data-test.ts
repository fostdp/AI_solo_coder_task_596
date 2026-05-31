import http from 'http';

console.log('\n' + '='.repeat(60));
console.log('TEST 3: 后端沉淀数据完整性验证');
console.log('='.repeat(60));

const API_BASE = 'http://localhost:3002/api';

interface Snapshot {
  id: number;
  name: string;
  urea_concentration: number;
  bacteria_density: number;
  cementation_degree: number;
  permeability_ratio: number;
  calcium_carbonate_mass: number;
  ph: number;
  simulation_time: number;
  created_at: string;
}

function httpRequest(options: http.RequestOptions, data?: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function runAPITests() {
  const results: { test: string; passed: boolean; message: string }[] = [];
  const failedCases: string[] = [];

  console.log('\n步骤1: 创建测试快照...');

  const testData = {
    name: `API测试 ${new Date().toISOString()}`,
    ureaConcentration: 0.5,
    bacteriaDensity: 1e8,
    cementationDegree: 45.5,
    permeabilityRatio: 0.55,
    calciumCarbonateMass: 4.85,
    pH: 8.2,
    simulationTime: 120,
  };

  try {
    const createResult = await httpRequest(
      {
        method: 'POST',
        hostname: 'localhost',
        port: 3002,
        path: '/api/snapshots',
        headers: { 'Content-Type': 'application/json' },
      },
      JSON.stringify(testData)
    );

    if (createResult.status === 201) {
      results.push({ test: '创建快照API', passed: true, message: '返回201状态码' });
    } else {
      results.push({ test: '创建快照API', passed: false, message: `返回${createResult.status}状态码` });
      failedCases.push(`  创建快照: 预期201, 实际${createResult.status}`);
    }

    const createdSnapshot: Snapshot = createResult.data;
    const snapshotId = createdSnapshot.id;

    console.log('\n步骤2: 验证数据字段完整性...');

    const requiredFields = [
      { field: 'id', check: (v: any) => v !== undefined && v !== null },
      { field: 'name', check: (v: any) => typeof v === 'string' && v.length > 0 },
      { field: 'urea_concentration', check: (v: any) => typeof v === 'number' && v > 0 },
      { field: 'bacteria_density', check: (v: any) => typeof v === 'number' && v > 0 },
      { field: 'cementation_degree', check: (v: any) => typeof v === 'number' && v >= 0 },
      { field: 'permeability_ratio', check: (v: any) => typeof v === 'number' && v >= 0 },
      { field: 'calcium_carbonate_mass', check: (v: any) => typeof v === 'number' && v >= 0 },
      { field: 'ph', check: (v: any) => typeof v === 'number' && v >= 0 },
      { field: 'simulation_time', check: (v: any) => typeof v === 'number' && v >= 0 },
      { field: 'created_at', check: (v: any) => typeof v === 'string' },
    ];

    console.log('  字段检查:');
    for (const { field, check } of requiredFields) {
      const value = createdSnapshot[field as keyof Snapshot];
      const passed = check(value);
      results.push({
        test: `字段 ${field}`,
        passed,
        message: passed ? `值=${JSON.stringify(value)}` : `缺失或无效`,
      });
      if (!passed) {
        failedCases.push(`  字段 ${field}: 缺失或无效, 值=${JSON.stringify(value)}`);
      }
      const status = passed ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m';
      console.log(`    ${status} ${field.padEnd(25)} = ${JSON.stringify(value)}`);
    }

    console.log('\n步骤3: 验证碳酸钙含量精度...');
    const caco3Precision = createdSnapshot.calcium_carbonate_mass;
    const caco3Passed = caco3Precision > 0 && Math.abs(caco3Precision - testData.calciumCarbonateMass) < 0.1;
    results.push({
      test: '碳酸钙含量精度',
      passed: caco3Passed,
      message: `写入=${testData.calciumCarbonateMass}, 读取=${caco3Precision}`,
    });
    if (!caco3Passed) {
      failedCases.push(`  碳酸钙含量: 写入${testData.calciumCarbonateMass}, 读取${caco3Precision}`);
    }

    console.log('\n步骤4: 验证渗透率数据...');
    const permPrecision = createdSnapshot.permeability_ratio;
    const permPassed = permPrecision > 0 && Math.abs(permPrecision - testData.permeabilityRatio) < 0.01;
    results.push({
      test: '渗透率比率精度',
      passed: permPassed,
      message: `写入=${testData.permeabilityRatio}, 读取=${permPrecision}`,
    });
    if (!permPassed) {
      failedCases.push(`  渗透率比率: 写入${testData.permeabilityRatio}, 读取${permPrecision}`);
    }

    console.log('\n步骤5: 验证pH值存储...');
    const pHStored = createdSnapshot.ph;
    const phPassed = Math.abs(pHStored - testData.pH) < 0.1;
    results.push({
      test: 'pH值存储',
      passed: phPassed,
      message: `写入=${testData.pH}, 读取=${pHStored}`,
    });
    if (!phPassed) {
      failedCases.push(`  pH值: 写入${testData.pH}, 读取${pHStored}`);
    }

    console.log('\n步骤6: 查询快照列表验证...');
    const listResult = await httpRequest({
      method: 'GET',
      hostname: 'localhost',
      port: 3002,
      path: '/api/snapshots',
    });

    const listPassed = listResult.status === 200 && Array.isArray(listResult.data);
    results.push({
      test: '快照列表API',
      passed: listPassed,
      message: listPassed ? `返回${listResult.data.length}条记录` : '返回格式错误',
    });
    if (!listPassed) {
      failedCases.push(`  快照列表: 状态=${listResult.status}, 格式=${typeof listResult.data}`);
    }

    console.log('\n步骤7: 清理测试数据...');
    await httpRequest({
      method: 'DELETE',
      hostname: 'localhost',
      port: 3002,
      path: `/api/snapshots/${snapshotId}`,
    });

    console.log('\n' + '='.repeat(60));
    console.log('断言验证总结:');
    console.log('='.repeat(60));

    let passedCount = 0;
    let failedCount = 0;

    for (const r of results) {
      if (r.passed) {
        passedCount++;
        console.log(`  \x1b[32m✓ ${r.test}\x1b[0m: ${r.message}`);
      } else {
        failedCount++;
        console.log(`  \x1b[31m✗ ${r.test}\x1b[0m: ${r.message}`);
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

    const dataAssertions = [
      { test: '包含碳酸钙含量 (calcium_carbonate_mass)', passed: 'calcium_carbonate_mass' in createdSnapshot },
      { test: '包含渗透率比率 (permeability_ratio)', passed: 'permeability_ratio' in createdSnapshot },
      { test: '包含胶结程度 (cementation_degree)', passed: 'cementation_degree' in createdSnapshot },
      { test: '包含pH值 (ph)', passed: 'ph' in createdSnapshot },
    ];

    console.log('\n核心数据字段检查:');
    for (const da of dataAssertions) {
      if (da.passed) {
        console.log(`  \x1b[32m✓ ${da.test}\x1b[0m`);
      } else {
        console.log(`  \x1b[31m✗ ${da.test}\x1b[0m`);
        failedCount++;
      }
    }

    if (failedCount === 0) {
      console.log('\n\x1b[32m✓ 所有测试通过!\x1b[0m');
    } else {
      console.log('\n\x1b[31m✗ 部分测试失败!\x1b[0m');
    }

    console.log('='.repeat(60));

    return failedCount === 0;
  } catch (error: any) {
    console.log('\n\x1b[31mAPI连接失败:\x1b[0m', error.message);
    console.log('请确保后端服务器正在运行 (端口 3002)');
    console.log('='.repeat(60));
    return false;
  }
}

runAPITests();
