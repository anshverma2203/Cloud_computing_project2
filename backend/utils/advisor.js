const { PRICING } = require('../config');

function round2(value) {
  return Math.round(value * 100) / 100;
}

// Rules checked in exact required order:
// 1. Custom code = no -> SaaS
// 2. Server control = full -> IaaS
// 3. Server control = some and skill = high -> IaaS
// 4. Otherwise -> PaaS
function pickModel(input) {
  const { server_control, cloud_skill, custom_code } = input;

  if (custom_code === 'no') {
    return {
      model: 'SaaS',
      reasons: [
        'You do not need custom application code, so ready-to-use SaaS software saves development time.',
        'The vendor manages hosting, updates, backups, and security for you.',
        'You can start using the tool quickly with minimal cloud administration.',
      ],
    };
  }

  if (server_control === 'full') {
    return {
      model: 'IaaS',
      reasons: [
        'You need full control over the server, operating system, and network settings.',
        'IaaS gives you raw virtual machines and storage that you can configure freely.',
        'It is well suited for custom deployments that cannot run inside managed platform limits.',
      ],
    };
  }

  if (server_control === 'some' && cloud_skill === 'high') {
    return {
      model: 'IaaS',
      reasons: [
        'Your team wants some server-level control and already has high cloud skills.',
        'With experienced engineers, IaaS lets you tune performance and manage infrastructure directly.',
        'It offers more flexibility than PaaS without risking misconfiguration.',
      ],
    };
  }

  return {
    model: 'PaaS',
    reasons: [
      'You need custom code, so a ready-made SaaS product will not cover your requirements.',
      'You do not require full low-level server access or a dedicated ops team.',
      'PaaS lets you deploy code quickly while the provider handles servers, OS patches, and scaling.',
    ],
  };
}

// monthly cost = base + (users * per_user) + (storage_gb * per_gb)
function calculateCosts(expectedUsers, storageGb, monthlyBudget) {
  const result = {};

  for (const model of Object.keys(PRICING)) {
    const rate = PRICING[model];
    const base = rate.base;
    const userCost = round2(expectedUsers * rate.per_user);
    const storageCost = round2(storageGb * rate.per_gb);
    const total = round2(base + userCost + storageCost);

    result[model] = {
      base,
      user_cost: userCost,
      storage_cost: storageCost,
      total,
      over_budget: total > monthlyBudget,
      budget_diff: round2(total - monthlyBudget),
    };
  }

  return result;
}

function generateAdvice(input) {
  const { model, reasons } = pickModel(input);
  const costs = calculateCosts(
    input.expected_users,
    input.storage_gb,
    input.monthly_budget
  );

  // Add a quick budget note to the explanation
  if (costs[model].over_budget) {
    reasons.push(
      `Note: Estimated ${model} cost (INR ${costs[model].total}) is above your budget of INR ${input.monthly_budget}.`
    );
  } else {
    reasons.push(
      `Estimated ${model} cost (INR ${costs[model].total}) fits within your budget of INR ${input.monthly_budget}.`
    );
  }

  return {
    recommended_model: model,
    reasons,
    costs,
  };
}

module.exports = { generateAdvice, calculateCosts, pickModel };
