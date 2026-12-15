'use strict';

function validateReviewCredentials(values) {
  for (const key of ['MAESTRO_REVIEW_EMAIL', 'MAESTRO_REVIEW_PASSWORD']) {
    const value = String(values[key] || '').trim();
    if (!value || /^(?:<|\[)?(?:redacted|masked|hidden)(?:>|\])?$/i.test(value) || /^[*•●]{3,}$/.test(value)) {
      throw new Error('Authenticated review checks blocked: securely enter a real ' + key + ' in this app’s preview environment. Empty or masked placeholders cannot be used.');
    }
  }
  return true;
}

module.exports = {validateReviewCredentials};
if (require.main === module) {
  try {
    validateReviewCredentials(process.env);
    console.log('Review credentials are present and are not masked placeholders.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
