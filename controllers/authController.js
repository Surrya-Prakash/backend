import User from '../models/User.js';
import Organization from '../models/Organization.js';

export const register = async (req, res) => {
  try {
    const { name, email, password, organizationName, role } = req.body;

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({
        success: false,
        error: 'User with this email already exists'
      });
    }

    // Handle organization
    let org;
    if (organizationName) {
      org = await Organization.findOne({ name: organizationName });
      if (!org) {
        org = await Organization.create({
          name: organizationName,
          domain: organizationName.toLowerCase().replace(/\s+/g, '-')
        });
      }
    } else {
      org = await Organization.findOne({ name: 'Default Organization' });
      if (!org) {
        org = await Organization.create({
          name: 'Default Organization',
          domain: 'default'
        });
      }
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      organization: org._id,
      role: role || 'viewer'
    });

    // Update org stats
    org.stats.totalUsers += 1;
    await org.save();

    const token = user.generateToken();

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        organization: {
          id: org._id,
          name: org.name
        }
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password').populate('organization');

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    const token = user.generateToken();

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        organization: user.organization
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('organization');
    
    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        organization: user.organization
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};
