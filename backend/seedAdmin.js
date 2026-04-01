import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

// User Schema
const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  role: String,
  isActive: Boolean,
  avatar: String,
  phone: String,
}, { timestamps: true });

const User = mongoose.model('User', userSchema);

const seedAdmin = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: 'admin@hostel.com' });

    if (existingAdmin) {
      console.log('Admin user already exists');
      console.log('Email: admin@hostel.com');
      console.log('Password: admin123');
    } else {
      // Create admin user
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('admin123', salt);

      const admin = await User.create({
        name: 'Admin',
        email: 'admin@hostel.com',
        password: hashedPassword,
        role: 'admin',
        isActive: true,
        avatar: '',
        phone: ''
      });

      console.log('Admin user created successfully!');
      console.log('Email: admin@hostel.com');
      console.log('Password: admin123');
      console.log('Role:', admin.role);
    }

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
};

seedAdmin();

