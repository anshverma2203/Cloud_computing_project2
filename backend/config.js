// All configurable pricing and system parameters live in this file.
// Prices are illustrative estimates in INR, not real cloud provider billing rates.

const PRICING = {
  IaaS: {
    base: 800,
    per_user: 0.5,
    per_gb: 5,
  },
  PaaS: {
    base: 500,
    per_user: 1,
    per_gb: 8,
  },
  SaaS: {
    base: 0,
    per_user: 15,
    per_gb: 2,
  },
};

const PROBLEM_NUMBER = 2;

const ALLOWED_SERVER_CONTROL = ['none', 'some', 'full'];
const ALLOWED_CLOUD_SKILL = ['low', 'medium', 'high'];
const ALLOWED_CUSTOM_CODE = ['yes', 'no'];

module.exports = {
  PRICING,
  PROBLEM_NUMBER,
  ALLOWED_SERVER_CONTROL,
  ALLOWED_CLOUD_SKILL,
  ALLOWED_CUSTOM_CODE,
};
