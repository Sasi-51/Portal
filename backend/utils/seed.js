require('dotenv').config();
const connectDB = require('../config/db');
const { User, Event, Alumni, Placement, Announcement, Internship } = require('../models');

const seed = async () => {
  await connectDB();
  console.log('🌱 Seeding database...');

  await User.deleteMany({});
  await Event.deleteMany({});
  await Alumni.deleteMany({});
  await Placement.deleteMany({});
  await Announcement.deleteMany({});
  await Internship.deleteMany({});

  // Admin
  await User.create({
    name:'System Administrator', email:process.env.ADMIN_EMAIL,
    password:process.env.ADMIN_PASSWORD, role:'admin', status:'active'
  });

  // HOD
  const hod = await User.create({
    name:'Dr. K. Lokesh', email:process.env.HOD_EMAIL,
    password:process.env.HOD_PASSWORD, role:'hod',
    facultyId:'HOD001', designation:'Professor & HOD',
    subject:'Machine Learning', experience:18, publications:42,
    phone:'9876543200', status:'active'
  });

  // Faculty
  await User.create([
    { name:'Dr. K. Ranjith', email:'ranjith@mtiet.edu.in', password:'Faculty@123', role:'faculty',
      facultyId:'F002', designation:'Associate Professor', subject:'Deep Learning', experience:12, publications:28 },
    { name:'Ms. K. Seerisha', email:'seerisha@mtiet.edu.in', password:'Faculty@123', role:'faculty',
      facultyId:'F003', designation:'Assistant Professor', subject:'Data Analytics', experience:6, publications:12 },
    { name:'Mr. Mahesh', email:'mahesh@mtiet.edu.in', password:'Faculty@123', role:'faculty',
      facultyId:'F004', designation:'Assistant Professor', subject:'Python Programming', experience:4, publications:6 },
  ]);

  // Students
  const students = await User.create([
    { name:'Bindu', email:'bindu@mtiet.edu', password:'Student@123', role:'student',
      rollNumber:'24HR1A3001', batch:'2024-28', section:'A', semester:2, phone:'9876543210',
      gender:'Female', category:'OC', skills:['Python','ML','React'], cgpa:8.7, status:'active' },
    { name:'Sruthi', email:'sruthi@mtiet.edu', password:'Student@123', role:'student',
      rollNumber:'24HR1A3052', batch:'2024-28', section:'A', semester:2, phone:'9123456780',
      gender:'Female', category:'BC-A', skills:['Java','DL','SQL'], cgpa:7.9, status:'active' },
    { name:'Sasidhar', email:'sasidhar@mtiet.edu', password:'Student@123', role:'student',
      rollNumber:'24HR1A3051', batch:'2024-28', section:'A', semester:2, phone:'9988112233',
      gender:'Male', category:'OC', skills:['ML','NLP','Python'], cgpa:9.2, status:'active' },
    { name:'Manoj', email:'manoj@mtiet.edu', password:'Student@123', role:'student',
      rollNumber:'24HR1A3039', batch:'2024-28', section:'A', semester:2, phone:'9456781230',
      gender:'Male', category:'SC', skills:['Python','CV'], cgpa:6.8, status:'warning' },
    { name:'Sonia Patel', email:'sonia@mtiet.edu', password:'Student@123', role:'student',
      rollNumber:'24HR1A30A1', batch:'2024-28', section:'A', semester:2, phone:'9321456780',
      gender:'Female', category:'BC-B', skills:['Data Analytics','R'], cgpa:8.1, status:'active' },
  ]);

  await Event.create([
    { title:'National AI Hackathon 2024', description:'24-hour AI challenge.',
      type:'Hackathon', date:new Date('2024-03-15'), venue:'Main Auditorium',
      prize:'₹50,000', status:'approved', createdBy:hod._id, approvedBy:hod._id },
    { title:'Expert Talk: LLMs & Agents', type:'Seminar',
      date:new Date('2024-02-28'), venue:'Seminar Hall', status:'completed', createdBy:hod._id },
  ]);

  await Alumni.create([
    { name:'Aditya Kumar',  batch:'2018-22', company:'Google',    role:'ML Engineer',    location:'Hyderabad', package:'₹28 LPA' },
    { name:'Deepika Rao',   batch:'2019-23', company:'Microsoft', role:'Data Scientist', location:'Bangalore', package:'₹24 LPA' },
    { name:'Suresh Babu',   batch:'2017-21', company:'Amazon',    role:'AI Researcher',  location:'Pune',      package:'₹32 LPA' },
    { name:'Meera Iyer',    batch:'2018-22', company:'Self',      role:'CEO, AIoT',      location:'Chennai',   package:'Founder'  },
  ]);

  await Placement.create([
    { student:students[0]._id, company:'Google',    role:'SWE Intern',         ctc:'₹8 LPA',  status:'selected', batch:'2024-28' },
    { student:students[2]._id, company:'Microsoft', role:'Data Science Intern', ctc:'₹7 LPA',  status:'selected', batch:'2024-28' },
    { student:students[1]._id, company:'TCS',       role:'Jr. Developer',       ctc:'₹4.5 LPA',status:'selected', batch:'2024-28' },
    { student:students[3]._id, company:'Wipro',     role:'Jr. Developer',       ctc:'₹3.5 LPA',status:'pending',  batch:'2024-28' },
  ]);

  await Announcement.create([
    { title:'Semester Exams Schedule', content:'Internal exams begin March 18. Check notice board.',
      type:'exam', audience:'students', postedBy:hod._id },
    { title:'TCS Smart Hiring Drive', content:'TCS campus drive on March 25. Register by March 20.',
      type:'placement', audience:'students', postedBy:hod._id },
  ]);

  console.log('\n✅ Seeded successfully!\n');
  console.log('LOGIN CREDENTIALS:');
  console.log('Admin   →', process.env.ADMIN_EMAIL,   '/', process.env.ADMIN_PASSWORD);
  console.log('HOD     →', process.env.HOD_EMAIL,     '/', process.env.HOD_PASSWORD);
  console.log('Faculty → ranjith@mtiet.edu.in / Faculty@123');
  console.log('Student → bindu@mtiet.edu / Student@123  (roll: 24HR1A3001)');
  process.exit(0);
};

seed().catch(err => { console.error(err); process.exit(1); });
