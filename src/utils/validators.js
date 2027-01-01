export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export function validateLogin({ email, password }) {
  const e = {};
  if (!email.trim()) e.email = 'Email is required.';
  else if (!isEmail(email)) e.email = 'Enter a valid email address.';
  if (!password) e.password = 'Password is required.';
  else if (password.length < 8) e.password = 'Password must be at least 8 characters.';
  return e;
}

export function validateRegister({ name, email, phone, password, confirm, agree }) {
  const e = {};
  if (name.trim().length < 2) e.name = 'Enter your full name.';
  if (!email.trim()) e.email = 'Email is required.';
  else if (!isEmail(email)) e.email = 'Enter a valid email address.';
  if (phone && !/^[0-9+\-\s]{7,15}$/.test(phone)) e.phone = 'Enter a valid phone number.';
  if (password.length < 8) e.password = 'Use at least 8 characters.';
  else if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) e.password = 'Include letters and numbers.';
  if (confirm !== password) e.confirm = 'Passwords do not match.';
  if (!agree) e.agree = 'Please accept the account terms to continue.';
  return e;
}

export function validateContact({ name, email, subject, message }) {
  const e = {};
  if (name.trim().length < 2) e.name = 'Enter your name.';
  if (!isEmail(email)) e.email = 'Enter a valid email address.';
  if (subject.trim().length < 3) e.subject = 'Enter a subject.';
  if (message.trim().length < 10) e.message = 'Message must be at least 10 characters.';
  return e;
}

export function validateReport({ title, type, description, address, longitude, latitude }) {
  const e = {};
  if (!title || title.trim().length < 5) e.title = 'Enter a complaint title of at least 5 characters.';
  if (!type) e.type = 'Select a waste type.';
  if (description.trim().length < 10) e.description = 'Describe the waste in at least 10 characters.';
  if (address.trim().length < 5) e.address = 'Enter the address or landmark.';
  const longitudeValue = Number(longitude);
  const latitudeValue = Number(latitude);
  if (longitude === '' || !Number.isFinite(longitudeValue) || longitudeValue < -180 || longitudeValue > 180) {
    e.longitude = 'Enter a valid longitude from -180 to 180.';
  }
  if (latitude === '' || !Number.isFinite(latitudeValue) || latitudeValue < -90 || latitudeValue > 90) {
    e.latitude = 'Enter a valid latitude from -90 to 90.';
  }
  return e;
}
