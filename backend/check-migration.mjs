import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
const r = await p.$queryRawUnsafe("SELECT column_name, data_type, column_default FROM information_schema.columns WHERE table_name = 'campo_personalizado' AND column_name = 'seccion'");
console.log(JSON.stringify(r));
const r2 = await p.$queryRawUnsafe("SELECT seccion, count(*) FROM campo_personalizado GROUP BY seccion");
console.log('Distribution:', JSON.stringify(r2));
await p.$disconnect();
