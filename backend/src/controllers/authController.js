const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const config = require('../config/env');

const googleClient = config.googleClientId
  ? new OAuth2Client(config.googleClientId, config.googleClientSecret || undefined)
  : null;

function signToken(userId) {
  return jwt.sign({ id: userId }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

function formatUserPayload(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    avatar: user.avatar,
    authProvider: user.authProvider,
    role: user.role,
    savedAddress: user.savedAddress || null,
    savedAddresses: user.savedAddresses || [],
    lastPaymentMethod: user.lastPaymentMethod || 'RAZORPAY',
  };
}

function sendAuthResponse(res, user, statusCode = 200) {
  const token = signToken(user._id);
  const cookieOptions = {
    httpOnly: true,
    sameSite: config.nodeEnv === 'production' ? 'none' : 'lax',
    secure: config.nodeEnv === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };

  res.cookie('aai_token', token, cookieOptions);
  return res.status(statusCode).json({
    success: true,
    token,
    user: formatUserPayload(user),
  });
}

async function register(req, res, next) {
  try {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required.',
      });
    }
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters.',
      });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists. Please log in.',
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone ? phone.trim() : '',
      password,
      authProvider: 'local',
    });

    return sendAuthResponse(res, user, 201);
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.password) {
      return res.status(401).json({
        success: false,
        message: 'This account uses Google Sign-In. Please continue with Google.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    return sendAuthResponse(res, user, 200);
  } catch (error) {
    next(error);
  }
}

async function googleAuth(req, res, next) {
  try {
    const { credential, code, redirectUri } = req.body;
    if (!config.googleClientId) {
      return res.status(503).json({
        success: false,
        message: 'Google Sign-In is currently unavailable. Please log in with email and password.',
      });
    }

    let payload;
    if (credential) {
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: config.googleClientId,
      });
      payload = ticket.getPayload();
    } else if (code && config.googleClientSecret) {
      const effectiveRedirectUri = redirectUri || config.googleRedirectUri || 'postmessage';
      const oauthClient = new OAuth2Client(
        config.googleClientId,
        config.googleClientSecret,
        effectiveRedirectUri
      );
      const { tokens } = await oauthClient.getToken(code);
      if (!tokens.id_token) {
        return res.status(400).json({
          success: false,
          message: 'Google sign-in did not return an ID token.',
        });
      }
      const ticket = await oauthClient.verifyIdToken({
        idToken: tokens.id_token,
        audience: config.googleClientId,
      });
      payload = ticket.getPayload();
    } else {
      return res.status(400).json({
        success: false,
        message: 'Google credential or authorization code is required.',
      });
    }

    if (!payload || !payload.email) {
      return res.status(400).json({
        success: false,
        message: 'Could not verify Google account email.',
      });
    }

    const email = payload.email.toLowerCase();
    let user = await User.findOne({ $or: [{ googleId: payload.sub }, { email }] });

    if (!user) {
      user = await User.create({
        name: payload.name || email.split('@')[0],
        email,
        googleId: payload.sub,
        avatar: payload.picture || '',
        authProvider: 'google',
      });
    } else {
      let changed = false;
      if (!user.googleId) {
        user.googleId = payload.sub;
        user.authProvider = user.password ? 'both' : 'google';
        changed = true;
      }
      if (!user.avatar && payload.picture) {
        user.avatar = payload.picture;
        changed = true;
      }
      if (changed) await user.save();
    }

    return sendAuthResponse(res, user, 200);
  } catch (error) {
    next(error);
  }
}

function logout(req, res) {
  res.clearCookie('aai_token');
  res.json({ success: true, message: 'Logged out successfully.' });
}

async function getMe(req, res) {
  res.json({ success: true, user: req.user });
}

async function updateProfile(req, res, next) {
  try {
    const { name, phone, savedAddress, lastPaymentMethod } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (name) user.name = name.trim();
    if (typeof phone === 'string') user.phone = phone.trim();
    if (savedAddress) user.savedAddress = savedAddress;
    if (lastPaymentMethod && ['RAZORPAY', 'COD'].includes(lastPaymentMethod)) {
      user.lastPaymentMethod = lastPaymentMethod;
    }

    await user.save();
    res.json({
      success: true,
      user: formatUserPayload(user),
    });
  } catch (error) {
    next(error);
  }
}

async function saveAddress(req, res, next) {
  try {
    const {
      addressId,
      label = 'Farm / Home',
      fullName,
      phone,
      street,
      villageOrCity,
      taluka = '',
      district,
      state = 'Maharashtra',
      pincode,
      setAsDefault = true,
      lastPaymentMethod,
    } = req.body;

    if (!fullName || !phone || !street || !villageOrCity || !district || !pincode) {
      return res.status(400).json({
        success: false,
        message: 'Complete address details are required.',
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (!Array.isArray(user.savedAddresses)) {
      user.savedAddresses = [];
    }

    const cleanAddr = {
      label: label.trim() || 'Farm / Home',
      fullName: fullName.trim(),
      phone: phone.trim(),
      street: street.trim(),
      villageOrCity: villageOrCity.trim(),
      taluka: taluka.trim(),
      district: district.trim(),
      state: state.trim() || 'Maharashtra',
      pincode: pincode.trim(),
    };

    if (setAsDefault) {
      user.savedAddresses.forEach((a) => {
        a.isDefault = false;
      });
    }

    if (addressId) {
      const existing = user.savedAddresses.id(addressId);
      if (existing) {
        Object.assign(existing, cleanAddr);
        if (setAsDefault) existing.isDefault = true;
      } else {
        user.savedAddresses.push({ ...cleanAddr, isDefault: Boolean(setAsDefault) });
      }
    } else {
      user.savedAddresses.push({
        ...cleanAddr,
        isDefault: Boolean(setAsDefault) || user.savedAddresses.length === 0,
      });
    }

    if (setAsDefault || !user.savedAddress) {
      user.savedAddress = cleanAddr;
      user.phone = cleanAddr.phone;
    }

    if (lastPaymentMethod && ['RAZORPAY', 'COD'].includes(lastPaymentMethod)) {
      user.lastPaymentMethod = lastPaymentMethod;
    }

    await user.save();
    res.json({ success: true, user: formatUserPayload(user) });
  } catch (error) {
    next(error);
  }
}

async function selectDefaultAddress(req, res, next) {
  try {
    const { addressId } = req.params;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const target = user.savedAddresses.id(addressId);
    if (!target) {
      return res.status(404).json({ success: false, message: 'Saved address not found.' });
    }

    user.savedAddresses.forEach((a) => {
      a.isDefault = a._id.toString() === addressId;
    });

    user.savedAddress = {
      label: target.label,
      fullName: target.fullName,
      phone: target.phone,
      street: target.street,
      villageOrCity: target.villageOrCity,
      taluka: target.taluka,
      district: target.district,
      state: target.state,
      pincode: target.pincode,
    };
    user.phone = target.phone;

    await user.save();
    res.json({ success: true, user: formatUserPayload(user) });
  } catch (error) {
    next(error);
  }
}

async function deleteAddress(req, res, next) {
  try {
    const { addressId } = req.params;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const target = user.savedAddresses.id(addressId);
    if (!target) {
      return res.status(404).json({ success: false, message: 'Saved address not found.' });
    }

    const wasDefault = target.isDefault;
    target.deleteOne();

    if (wasDefault && user.savedAddresses.length > 0) {
      const nextDefault = user.savedAddresses[0];
      nextDefault.isDefault = true;
      user.savedAddress = {
        label: nextDefault.label,
        fullName: nextDefault.fullName,
        phone: nextDefault.phone,
        street: nextDefault.street,
        villageOrCity: nextDefault.villageOrCity,
        taluka: nextDefault.taluka,
        district: nextDefault.district,
        state: nextDefault.state,
        pincode: nextDefault.pincode,
      };
    } else if (user.savedAddresses.length === 0) {
      user.savedAddress = undefined;
    }

    await user.save();
    res.json({ success: true, user: formatUserPayload(user) });
  } catch (error) {
    next(error);
  }
}

async function getAllUsersAdmin(req, res, next) {
  try {
    const users = await User.find({})
      .select('name email phone authProvider role createdAt')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, users });
  } catch (error) {
    next(error);
  }
}

async function updateUserRoleAdmin(req, res, next) {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!['customer', 'admin'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role. Must be customer or admin.',
      });
    }

    if (id === req.user._id.toString() && role !== 'admin') {
      return res.status(400).json({
        success: false,
        message: 'You cannot remove your own admin role.',
      });
    }

    const updated = await User.findByIdAndUpdate(
      id,
      { $set: { role } },
      { new: true, runValidators: true }
    )
      .select('name email phone authProvider role createdAt')
      .lean();

    if (!updated) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.json({ success: true, user: updated });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login,
  googleAuth,
  logout,
  getMe,
  updateProfile,
  saveAddress,
  selectDefaultAddress,
  deleteAddress,
  getAllUsersAdmin,
  updateUserRoleAdmin,
};
