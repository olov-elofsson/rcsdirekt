import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_kunder_status" AS ENUM('onboarding', 'active', 'paused', 'ended');
  CREATE TYPE "public"."enum_kunder_sender" AS ENUM('none', 'submitted', 'approved');
  CREATE TYPE "public"."enum_kunder_rhythm" AS ENUM('week', 'twoWeeks', 'month', 'quarter', 'adhoc');
  CREATE TABLE "kunder" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"status" "enum_kunder_status" DEFAULT 'onboarding' NOT NULL,
  	"sender" "enum_kunder_sender" DEFAULT 'none' NOT NULL,
  	"rhythm" "enum_kunder_rhythm" DEFAULT 'month',
  	"owner_id" integer,
  	"contact_name" varchar,
  	"email" varchar,
  	"phone" varchar,
  	"inquiry_id" integer,
  	"note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "kampanjer" DROP CONSTRAINT "kampanjer_contact_id_forfragningar_id_fk";
  
  DROP INDEX "kampanjer_contact_idx";
  ALTER TABLE "kampanjer" ADD COLUMN "customer_id" integer;
  -- Campaigns named their customer in plain text: each name becomes a customer, linked to the
  -- inquiry its campaigns pointed at, before the text column goes.
  INSERT INTO "kunder" ("name", "status", "inquiry_id")
    SELECT "customer", 'active', MIN("contact_id") FROM "kampanjer" GROUP BY "customer";
  UPDATE "kampanjer" k SET "customer_id" = c."id" FROM "kunder" c WHERE c."name" = k."customer";
  ALTER TABLE "kampanjer" ALTER COLUMN "customer_id" SET NOT NULL;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "kunder_id" integer;
  ALTER TABLE "kunder" ADD CONSTRAINT "kunder_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "kunder" ADD CONSTRAINT "kunder_inquiry_id_forfragningar_id_fk" FOREIGN KEY ("inquiry_id") REFERENCES "public"."forfragningar"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "kunder_owner_idx" ON "kunder" USING btree ("owner_id");
  CREATE INDEX "kunder_inquiry_idx" ON "kunder" USING btree ("inquiry_id");
  CREATE INDEX "kunder_updated_at_idx" ON "kunder" USING btree ("updated_at");
  CREATE INDEX "kunder_created_at_idx" ON "kunder" USING btree ("created_at");
  ALTER TABLE "kampanjer" ADD CONSTRAINT "kampanjer_customer_id_kunder_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."kunder"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_kunder_fk" FOREIGN KEY ("kunder_id") REFERENCES "public"."kunder"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "kampanjer_customer_idx" ON "kampanjer" USING btree ("customer_id");
  CREATE INDEX "payload_locked_documents_rels_kunder_id_idx" ON "payload_locked_documents_rels" USING btree ("kunder_id");
  ALTER TABLE "kampanjer" DROP COLUMN "customer";
  ALTER TABLE "kampanjer" DROP COLUMN "contact_id";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "kampanjer" DROP CONSTRAINT "kampanjer_customer_id_kunder_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_kunder_fk";
  
  DROP INDEX "kampanjer_customer_idx";
  DROP INDEX "payload_locked_documents_rels_kunder_id_idx";
  ALTER TABLE "kampanjer" ADD COLUMN "customer" varchar NOT NULL DEFAULT '';
  ALTER TABLE "kampanjer" ADD COLUMN "contact_id" integer;
  ALTER TABLE "kampanjer" ADD CONSTRAINT "kampanjer_contact_id_forfragningar_id_fk" FOREIGN KEY ("contact_id") REFERENCES "public"."forfragningar"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "kampanjer_contact_idx" ON "kampanjer" USING btree ("contact_id");
  UPDATE "kampanjer" k SET "customer" = c."name", "contact_id" = c."inquiry_id" FROM "kunder" c WHERE c."id" = k."customer_id";
  ALTER TABLE "kunder" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "kunder" CASCADE;
  ALTER TABLE "kampanjer" DROP COLUMN "customer_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "kunder_id";
  DROP TYPE "public"."enum_kunder_status";
  DROP TYPE "public"."enum_kunder_sender";
  DROP TYPE "public"."enum_kunder_rhythm";`)
}
