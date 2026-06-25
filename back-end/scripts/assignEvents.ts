import prisma from "../src/prisma/client"; // Sesuaikan path ke prisma client Anda

async function main() {
  const ORGANIZER_ID = 2; // Ganti dengan ID Organizer yang sah

  console.log("Memulai proses migrasi data...");

  const result = await prisma.events.updateMany({
    where: {
      organizer_id: null, // Filter event yang belum punya pemilik
    },
    data: {
      organizer_id: ORGANIZER_ID,
    },
  });

  console.log(`Berhasil! ${result.count} event telah diberikan ke Organizer ID: ${ORGANIZER_ID}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });