const { PrismaClient } = require('@prisma/client');

// One shared client per process. Creating many exhausts DB connections.
const prisma = new PrismaClient();

module.exports = prisma;