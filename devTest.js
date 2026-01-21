const db = require('./src/db/main');
const { getAvaliabilityArray } = require('./src/db/schedule');




// console.log('Selecting all users...');
// const users = await db.Users.selectAll();
// console.log(users);

// console.log('Selecting all locations...');
// const loc = await db.Location.selectAll();
// console.log(loc);

// console.log('Selecting all schedules...');
// const schedules = await db.Schedules.selectAll();
// console.log(schedules);

// console.log('Patching User by ID...');
// await db.Users.updateUser(14, {
//     name: 'Updated Name',
//     lastName: 'Updated LastName',
//     password: "********",
// 	email: "teste15@mail.com"
// });

// isMatch = await db.Users.authenticateUser(14, "********")
// console.log('User authenticated:', isMatch);

// getAvaliabilityArray(1, '2023-10-01 00:00:00', '2023-10-01 23:59:59'
// ).then((result) => {
//     console.log('Availability:', result);
// }).catch((error) => {
//     console.error('Error checking availability:', error);
// });

