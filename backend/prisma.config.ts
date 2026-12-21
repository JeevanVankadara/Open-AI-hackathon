import 'dotenv/config';
import { definePrismaConfig } from "prisma/config";
import { defineConfig, postgres15, postgresDriver } from '@prisma/orm-postgres/config';

export default definePrismaConfig({
  orm: defineConfig({
    contract: {
      path: './models/*.prisma',
      requiredCapabilities: [...postgres15, ...postgresDriver],
    },
    db: { connection: process.env.DATABASE_URI },
  }),
  skills: {
    agents: ["claude", "cursor", "agents", "devin"],
  },
});
