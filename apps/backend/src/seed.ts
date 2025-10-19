import { PrismaClient, UserRole, Difficulty, Visibility } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // Create sample users
  const user1 = await prisma.user.upsert({
    where: { discordId: 'sample_discord_id_1' },
    update: {},
    create: {
      discordId: 'sample_discord_id_1',
      username: 'RetroHacker',
      avatar: 'https://cdn.discordapp.com/avatars/sample/avatar1.png',
      role: UserRole.USER,
    },
  })

  const _user2 = await prisma.user.upsert({
    where: { discordId: 'sample_discord_id_2' },
    update: {},
    create: {
      discordId: 'sample_discord_id_2',
      username: 'PixelMaster',
      avatar: 'https://cdn.discordapp.com/avatars/sample/avatar2.png',
      role: UserRole.USER,
    },
  })

  console.log('✅ Created sample users')

  // Create sample computer
  const computer = await prisma.computer.create({
    data: {
      name: 'My First Computer',
      description: 'A simple 8-bit computer simulation',
      memorySize: 65536,
      cpuSpeed: 1000000,
      palette: ['#000000', '#FFFFFF', '#00FF00', '#FF0000', '#0000FF', '#FFFF00'],
      ownerId: user1.id,
      visibility: Visibility.PUBLIC,
    },
  })

  console.log('✅ Created sample computer')

  // Create sample project
  const _project = await prisma.project.create({
    data: {
      name: 'Hello World',
      description: 'My first assembly program',
      sourceCode: `; Hello World Program
        ORG 0x0000
        LDA #0x48    ; 'H'
        STA 0x8000
        LDA #0x65    ; 'e'
        STA 0x8001
        HLT`,
      computerId: computer.id,
      authorId: user1.id,
      visibility: Visibility.PUBLIC,
    },
  })

  console.log('✅ Created sample project')

  // Create sample challenges
  const _challenge1 = await prisma.challenge.create({
    data: {
      title: 'Add Two Numbers',
      description: 'Write a program that adds two numbers stored in memory',
      difficulty: Difficulty.BEGINNER,
      category: 'Arithmetic',
      testCases: [
        { input: { a: 5, b: 3 }, output: 8 },
        { input: { a: 10, b: 20 }, output: 30 },
      ],
      points: 50,
      published: true,
      featured: true,
    },
  })

  const _challenge2 = await prisma.challenge.create({
    data: {
      title: 'Fibonacci Sequence',
      description: 'Generate the first N Fibonacci numbers',
      difficulty: Difficulty.MEDIUM,
      category: 'Algorithms',
      testCases: [
        { input: { n: 5 }, output: [0, 1, 1, 2, 3] },
        { input: { n: 8 }, output: [0, 1, 1, 2, 3, 5, 8, 13] },
      ],
      points: 150,
      published: true,
    },
  })

  console.log('✅ Created sample challenges')

  // Create sample achievements
  await prisma.achievement.createMany({
    data: [
      {
        name: 'First Steps',
        description: 'Complete your first challenge',
        icon: '🎯',
        category: 'Getting Started',
        points: 10,
        criteria: { type: 'challenge_count', value: 1 },
      },
      {
        name: 'Code Warrior',
        description: 'Complete 10 challenges',
        icon: '⚔️',
        category: 'Challenges',
        points: 100,
        criteria: { type: 'challenge_count', value: 10 },
      },
      {
        name: 'Social Butterfly',
        description: 'Follow 5 other users',
        icon: '🦋',
        category: 'Social',
        points: 25,
        criteria: { type: 'follow_count', value: 5 },
      },
    ],
  })

  console.log('✅ Created sample achievements')
  console.log('🎉 Seeding complete!')
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
