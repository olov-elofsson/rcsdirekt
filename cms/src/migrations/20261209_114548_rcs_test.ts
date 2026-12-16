import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_rcstest_status" AS ENUM('sent', 'replied', 'contact', 'done', 'stopped', 'failed');
  CREATE TABLE "rcstest" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"phone" varchar NOT NULL,
  	"status" "enum_rcstest_status" DEFAULT 'sent' NOT NULL,
  	"last_sent_at" timestamp(3) with time zone,
  	"last_reply_at" timestamp(3) with time zone,
  	"remind" boolean DEFAULT false,
  	"reminded_at" timestamp(3) with time zone,
  	"text_replies" numeric DEFAULT 0,
  	"log" varchar,
  	"note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "rcstest_id" integer;
  CREATE UNIQUE INDEX "rcstest_phone_idx" ON "rcstest" USING btree ("phone");
  CREATE INDEX "rcstest_updated_at_idx" ON "rcstest" USING btree ("updated_at");
  CREATE INDEX "rcstest_created_at_idx" ON "rcstest" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_rcstest_fk" FOREIGN KEY ("rcstest_id") REFERENCES "public"."rcstest"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_rcstest_id_idx" ON "payload_locked_documents_rels" USING btree ("rcstest_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "rcstest" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "rcstest" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_rcstest_fk";
  
  DROP INDEX "payload_locked_documents_rels_rcstest_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "rcstest_id";
  DROP TYPE "public"."enum_rcstest_status";`)
}
