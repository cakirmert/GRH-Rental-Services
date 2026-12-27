import "dotenv/config"
import { definePrismaConfig } from "prisma/config"
import {
  defineConfig,
  postgres15,
  postgresDriver,
  prisma7Schema,
} from "@prisma/orm-postgres/config"

export default definePrismaConfig({
  orm: defineConfig({
    contract: prisma7Schema("prisma/schema.prisma", {
      requiredCapabilities: [...postgres15, ...postgresDriver],
    }),
    output: "generated/prisma8",
    db: { connection: process.env.DATABASE_URL },
  }),
})
