import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('A iniciar a criação do Super Admin...');

  // Cria ou atualiza o usuário do seu pai
  const admin = await prisma.aluno.upsert({
    where: { matricula: 'Leandro_Pimentel' },
    update: {
      senha: 'Leop1b2b3',
      perfil: 'ADMIN',
    },
    create: {
      nome: 'Leandro Pimentel',
      matricula: 'Leandro_Pimentel',
      senha: 'Leop1b2b3',
      perfil: 'ADMIN',
    },
  });

  console.log('✅ Super Admin criado com sucesso:');
  console.log(`👤 Usuário: ${admin.matricula}`);
  console.log(`🔑 Perfil: ${admin.perfil}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });