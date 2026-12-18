import 'dotenv/config';
import mongoose from 'mongoose';
import Ticket from '../models/Ticket.js';
import User from '../models/User.js';
import { assertDemoDatabaseUri } from '../utils/demoDatabase.js';

const demoTickets = [
  {
    title: 'Unable to access the shared workspace',
    description: 'I receive an access denied message when opening the team workspace. I can sign in successfully, and the issue started this morning.',
    category: 'Technical',
    priority: 'High',
    status: 'In Progress',
    assigned: true,
    dueInDays: 2
  },
  {
    title: 'November subscription invoice is missing',
    description: 'The latest invoice is not available in Billing > Invoices. Please check whether it was generated and confirm where I can download it.',
    category: 'Billing',
    priority: 'Medium',
    status: 'Open',
    assigned: false
  },
  {
    title: 'Two-factor verification code does not arrive',
    description: 'I have requested a verification code several times but none have arrived. I checked spam and confirmed that my account email is correct.',
    category: 'Account',
    priority: 'Urgent',
    status: 'Open',
    assigned: true,
    dueInDays: 1
  },
  {
    title: 'CSV export stays at 97 percent',
    description: 'Exporting the monthly activity report remains at 97 percent for about ten minutes. Smaller reports download normally.',
    category: 'Technical',
    priority: 'High',
    status: 'In Progress',
    assigned: true,
    dueInDays: 3
  },
  {
    title: 'Please update our billing contact',
    description: 'Please change the billing contact for future invoices to the finance team address listed in our account profile.',
    category: 'Billing',
    priority: 'Low',
    status: 'Resolved',
    assigned: true
  },
  {
    title: 'Request access to the analytics dashboard',
    description: 'I need read-only access to the analytics dashboard to prepare the weekly team report.',
    category: 'Account',
    priority: 'Medium',
    status: 'Open',
    assigned: false
  },
  {
    title: 'Invite a teammate to our workspace',
    description: 'Could you point me to the steps for inviting a teammate and choosing the right workspace role?',
    category: 'General',
    priority: 'Low',
    status: 'Closed',
    assigned: true
  },
  {
    title: 'Imported contacts show duplicate records',
    description: 'A recent CSV import created duplicate contact rows. The file contains unique email addresses and was uploaded only once.',
    category: 'Technical',
    priority: 'Medium',
    status: 'Open',
    assigned: false
  }
];

async function ensureDemoUser({ name, email, role, password }) {
  let user = await User.findOne({ email }).select('+password');
  if (!user) return User.create({ name, email, role, password });

  user.role = role;
  user.password = password;
  await user.save();
  return user;
}

async function seedDemo() {
  if (process.env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error('Set ALLOW_DEMO_SEED=true in this terminal to confirm demo seeding.');
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Demo seeding is disabled when NODE_ENV=production.');
  }

  const uri = assertDemoDatabaseUri(process.env.DEMO_MONGODB_URI);
  const password = process.env.DEMO_USER_PASSWORD;
  if (!password || password.length < 8) {
    throw new Error('DEMO_USER_PASSWORD must be at least 8 characters.');
  }

  try {
    await mongoose.connect(uri);
    const [requester, agent] = await Promise.all([
      ensureDemoUser({ name: 'Demo Requester', email: 'demo.requester@helphub.test', role: 'user', password }),
      ensureDemoUser({ name: 'Demo Support Agent', email: 'demo.agent@helphub.test', role: 'agent', password })
    ]);
    await ensureDemoUser({
      name: 'Demo Administrator',
      email: 'demo.admin@helphub.test',
      role: 'admin',
      password
    });

    await Promise.all(demoTickets.map(ticket => {
      const { assigned, dueInDays, ...fields } = ticket;
      return Ticket.updateOne(
        { createdBy: requester._id, title: fields.title },
        {
          $set: {
            ...fields,
            createdBy: requester._id,
            assignedTo: assigned ? agent._id : null,
            dueDate: dueInDays ? new Date(Date.now() + dueInDays * 86400000) : null
          }
        },
        { upsert: true, runValidators: true }
      );
    }));

    console.log(`Demo data ready in helphub_demo: 3 accounts and ${demoTickets.length} tickets.`);
    console.log('Demo logins: demo.requester@helphub.test, demo.agent@helphub.test, and demo.admin@helphub.test (use DEMO_USER_PASSWORD).');
  } finally {
    await mongoose.disconnect();
  }
}

seedDemo().catch(error => {
  console.error(`Demo seed failed: ${error.message}`);
  process.exitCode = 1;
});
