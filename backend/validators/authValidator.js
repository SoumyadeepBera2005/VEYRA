function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function validateRegister(body) {
  const errors = [];
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!name || name.length > 100) {
    errors.push('Name is required and must be at most 100 characters.');
  }
  if (!isValidEmail(email) || email.length > 150) {
    errors.push('A valid email address is required.');
  }
  if (password.length < 6) {
    errors.push('Password must be at least 6 characters.');
  }

  return { errors, data: { name, email, password } };
}

function validateLogin(body) {
  const errors = [];
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!isValidEmail(email)) {
    errors.push('A valid email address is required.');
  }
  if (!password) {
    errors.push('Password is required.');
  }

  return { errors, data: { email, password } };
}

module.exports = { isValidEmail, validateRegister, validateLogin };
