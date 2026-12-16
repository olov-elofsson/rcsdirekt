import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_kampanjer_status" AS ENUM('idea', 'draft', 'review', 'approved', 'sent', 'cancelled');
  CREATE TYPE "public"."enum_kampanjer_message_type" AS ENUM('basic', 'single', 'conversation');
  ALTER TYPE "public"."enum_forfragningar_status" ADD VALUE 'contacted' BEFORE 'done';
  ALTER TYPE "public"."enum_forfragningar_status" ADD VALUE 'ongoing' BEFORE 'done';
  ALTER TYPE "public"."enum_forfragningar_status" ADD VALUE 'customer' BEFORE 'done';
  ALTER TYPE "public"."enum_forfragningar_status" ADD VALUE 'lost' BEFORE 'done';
  CREATE TABLE "kampanjer_buttons" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"action" varchar
  );
  
  CREATE TABLE "kampanjer" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"customer" varchar NOT NULL,
  	"contact_id" integer,
  	"send_at" timestamp(3) with time zone,
  	"status" "enum_kampanjer_status" DEFAULT 'idea' NOT NULL,
  	"message_type" "enum_kampanjer_message_type",
  	"owner_id" integer,
  	"audience" varchar,
  	"recipients" numeric,
  	"text" varchar,
  	"image_id" integer,
  	"fallback" varchar,
  	"note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "forfragningar" ADD COLUMN "owner_id" integer;
  ALTER TABLE "forfragningar" ADD COLUMN "follow_up" timestamp(3) with time zone;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "kampanjer_id" integer;
  ALTER TABLE "kampanjer_buttons" ADD CONSTRAINT "kampanjer_buttons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."kampanjer"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "kampanjer" ADD CONSTRAINT "kampanjer_contact_id_forfragningar_id_fk" FOREIGN KEY ("contact_id") REFERENCES "public"."forfragningar"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "kampanjer" ADD CONSTRAINT "kampanjer_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "kampanjer" ADD CONSTRAINT "kampanjer_image_id_underlag_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."underlag"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "kampanjer_buttons_order_idx" ON "kampanjer_buttons" USING btree ("_order");
  CREATE INDEX "kampanjer_buttons_parent_id_idx" ON "kampanjer_buttons" USING btree ("_parent_id");
  CREATE INDEX "kampanjer_contact_idx" ON "kampanjer" USING btree ("contact_id");
  CREATE INDEX "kampanjer_send_at_idx" ON "kampanjer" USING btree ("send_at");
  CREATE INDEX "kampanjer_owner_idx" ON "kampanjer" USING btree ("owner_id");
  CREATE INDEX "kampanjer_image_idx" ON "kampanjer" USING btree ("image_id");
  CREATE INDEX "kampanjer_updated_at_idx" ON "kampanjer" USING btree ("updated_at");
  CREATE INDEX "kampanjer_created_at_idx" ON "kampanjer" USING btree ("created_at");
  ALTER TABLE "forfragningar" ADD CONSTRAINT "forfragningar_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_kampanjer_fk" FOREIGN KEY ("kampanjer_id") REFERENCES "public"."kampanjer"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "forfragningar_owner_idx" ON "forfragningar" USING btree ("owner_id");
  CREATE INDEX "payload_locked_documents_rels_kampanjer_id_idx" ON "payload_locked_documents_rels" USING btree ("kampanjer_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "kampanjer_buttons" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "kampanjer" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "kampanjer_buttons" CASCADE;
  DROP TABLE "kampanjer" CASCADE;
  ALTER TABLE "forfragningar" DROP CONSTRAINT "forfragningar_owner_id_users_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_kampanjer_fk";
  
  ALTER TABLE "forfragningar" ALTER COLUMN "status" SET DATA TYPE text;
  ALTER TABLE "forfragningar" ALTER COLUMN "status" SET DEFAULT 'new'::text;
  DROP TYPE "public"."enum_forfragningar_status";
  CREATE TYPE "public"."enum_forfragningar_status" AS ENUM('new', 'done');
  ALTER TABLE "forfragningar" ALTER COLUMN "status" SET DEFAULT 'new'::"public"."enum_forfragningar_status";
  ALTER TABLE "forfragningar" ALTER COLUMN "status" SET DATA TYPE "public"."enum_forfragningar_status" USING "status"::"public"."enum_forfragningar_status";
  DROP INDEX "forfragningar_owner_idx";
  DROP INDEX "payload_locked_documents_rels_kampanjer_id_idx";
  ALTER TABLE "forfragningar" DROP COLUMN "owner_id";
  ALTER TABLE "forfragningar" DROP COLUMN "follow_up";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "kampanjer_id";
  DROP TYPE "public"."enum_kampanjer_status";
  DROP TYPE "public"."enum_kampanjer_message_type";`)
}
