const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { logger } = require('../middleware/loggingMiddleware');

// POST /api/auth/register
exports.register = async (req, res) => {
  const { name, email, rollNo, accessCode, password, mobileNo, githubUsername } = req.body;

  if (!name || !email || !rollNo || !accessCode || !password || !mobileNo || !githubUsername) {
    await logger.LogWarn('Registration validation failed: Missing fields');
    return res.status(400).json({ success: false, message: 'All fields are required.' });
  }

  try {
    // 1. Check if user already exists in local DB
    const userExists = await User.findOne({ email });
    if (userExists) {
      await logger.LogWarn(`Registration failed: User with email ${email} already exists`);
      return res.status(400).json({ success: false, message: 'User already exists.' });
    }

    // 2. Call external test server to register and get clientID/clientSecret
    const registerUrl = process.env.EXTERNAL_REGISTER_API || 'http://4.224.186.213/evaluation-service/register';
    await logger.LogInfo(`Fwd registration request to external API: ${registerUrl}`);

    const registerResponse = await fetch(registerUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, rollNo, accessCode, mobileNo, githubUsername })
    });

    const registerData = await registerResponse.json();

    if (!registerResponse.ok) {
      await logger.LogError(`External Registration API returned error: ${JSON.stringify(registerData)}`);
      return res.status(registerResponse.status).json({
        success: false,
        message: 'External registration failed.',
        error: registerData
      });
    }

    // Extract client credentials
    const { clientID, clientSecret } = registerData;
    if (!clientID || !clientSecret) {
      await logger.LogFatal('External registration succeeded but clientID/clientSecret were missing in response');
      return res.status(500).json({ success: false, message: 'Invalid response from external registration server.' });
    }

    // 3. Hash local password and save user
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = new User({
      name,
      email,
      rollNo,
      accessCode,
      mobileNo,
      githubUsername,
      clientID,
      clientSecret,
      password: hashedPassword
    });

    await user.save();
    await logger.LogInfo(`Successfully registered user ${email} in local DB and external server.`);

    return res.status(201).json({
      success: true,
      message: 'User registered successfully.',
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        rollNo: user.rollNo,
        clientID: user.clientID
      }
    });

  } catch (error) {
    await logger.LogError(`Registration Handler Exception: ${error.message}`);
    return res.status(500).json({ success: false, message: 'Server error during registration.', error: error.message });
  }
};

// POST /api/auth/login
exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Please provide email and password.' });
  }

  try {
    // 1. Fetch user from database
    const user = await User.findOne({ email });
    if (!user) {
      await logger.LogWarn(`Login failed: Invalid email attempt: ${email}`);
      return res.status(400).json({ success: false, message: 'Invalid credentials.' });
    }

    // 2. Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      await logger.LogWarn(`Login failed: Password mismatch for ${email}`);
      return res.status(400).json({ success: false, message: 'Invalid credentials.' });
    }

    // 3. Fetch fresh token from external authentication endpoint using credentials
    const authUrl = process.env.EXTERNAL_AUTH_API || 'http://4.224.186.213/evaluation-service/auth';
    await logger.LogInfo(`Authenticating against external API: ${authUrl}`);

    let externalToken = '';
    try {
      const authResponse = await fetch(authUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: "AffordGud",
          clientID: user.clientID,
          clientSecret: user.clientSecret,
          ownerName: user.name,
          ownerEmail: user.email,
          rollNo: user.rollNo
        })
      });

      const authData = await authResponse.json();

      if (authResponse.ok && authData.access_token) {
        externalToken = authData.access_token;
        await logger.LogInfo('Successfully retrieved fresh Bearer token from external server.');
      } else {
        await logger.LogWarn(`External Auth returned non-OK status: ${authResponse.status}. Msg: ${JSON.stringify(authData)}`);
      }
    } catch (apiError) {
      await logger.LogError(`Failed to connect to external auth server: ${apiError.message}. Proceeding with local token.`);
    }

    // 4. Generate local token
    const jwtSecret = process.env.JWT_SECRET || 'supersecretjwtsecretkey12345';
    const localToken = jwt.sign(
      { id: user._id, name: user.name, email: user.email, rollNo: user.rollNo, role: user.role },
      jwtSecret,
      { expiresIn: '24h' }
    );

    await logger.LogInfo(`User ${email} authenticated successfully.`);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token: localToken,
      externalToken: externalToken, // Return the evaluation service token
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        rollNo: user.rollNo,
        role: user.role
      }
    });

  } catch (error) {
    await logger.LogError(`Login Handler Exception: ${error.message}`);
    return res.status(500).json({ success: false, message: 'Server error during login.', error: error.message });
  }
};

// GET /api/auth/me (Verify token and return profile)
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    return res.status(200).json({ success: true, data: user });
  } catch (error) {
    await logger.LogError(`GetMe Handler Exception: ${error.message}`);
    return res.status(500).json({ success: false, message: 'Server error retrieving profile.' });
  }
};
