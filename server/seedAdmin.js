const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
require('dotenv').config();

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('Connected to DB');

    const adminExists = await User.findOne({ email: 'admin@hotel.com' });
    if (!adminExists) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await User.create({
        name: 'Admin',
        email: 'admin@hotel.com',
        password: hashedPassword,
        role: 'admin'
      });
      console.log('Default admin user created successfully!');
      console.log('   Email: admin@hotel.com');
      console.log('   Password: admin123');
    } else {
      console.log('Admin user already exists');
    }

    mongoose.connection.close();
  })
  .catch(err => console.error(err));