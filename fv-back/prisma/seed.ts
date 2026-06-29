import { PrismaClient, RoleName } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const roles: RoleName[] = ['ADMIN', 'CORPORATE', 'INDIVIDUAL'];

  for (const name of roles) {
    await prisma.role.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  const seedUsers = [
    {
      email: process.env.SEED_ADMIN_EMAIL ?? 'admin@finovate.local',
      password: process.env.SEED_ADMIN_PASSWORD ?? 'Admin@123456',
      fullName: 'مدیر سیستم',
      title: 'مدیر فنی',
      department: 'IT',
      role: RoleName.ADMIN,
    },
    {
      email: process.env.SEED_CORPORATE_EMAIL ?? 'corporate@finovate.local',
      password: process.env.SEED_CORPORATE_PASSWORD ?? 'Corporate@123456',
      fullName: 'علی رضایی',
      title: 'مدیر مالی',
      department: 'مالی',
      role: RoleName.CORPORATE,
    },
    {
      email: process.env.SEED_INDIVIDUAL_EMAIL ?? 'individual@finovate.local',
      password: process.env.SEED_INDIVIDUAL_PASSWORD ?? 'Individual@123456',
      fullName: 'سارا احمدی',
      title: 'سرمایه‌گذار',
      department: 'شخصی',
      role: RoleName.INDIVIDUAL,
    },
  ];

  for (const user of seedUsers) {
    const role = await prisma.role.findUniqueOrThrow({
      where: { name: user.role },
    });
    const passwordHash = await bcrypt.hash(user.password, 12);

    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        passwordHash,
        fullName: user.fullName,
        title: user.title,
        department: user.department,
        roleId: role.id,
        isActive: true,
      },
      create: {
        email: user.email,
        passwordHash,
        fullName: user.fullName,
        title: user.title,
        department: user.department,
        roleId: role.id,
      },
    });
  }

  console.log('Seed completed: 3 roles and 3 sample users.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
