import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_forfragningar_type" ADD VALUE IF NOT EXISTS 'onboarding';
  CREATE TABLE "forfragningar_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"underlag_id" integer
  );
  
  CREATE TABLE "underlag" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"purpose" varchar,
  	"prefix" varchar DEFAULT 'cms-underlag',
  	"_objectkey" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "underlag_id" integer;
  ALTER TABLE "forfragningar_rels" ADD CONSTRAINT "forfragningar_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."forfragningar"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "forfragningar_rels" ADD CONSTRAINT "forfragningar_rels_underlag_fk" FOREIGN KEY ("underlag_id") REFERENCES "public"."underlag"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "forfragningar_rels_order_idx" ON "forfragningar_rels" USING btree ("order");
  CREATE INDEX "forfragningar_rels_parent_idx" ON "forfragningar_rels" USING btree ("parent_id");
  CREATE INDEX "forfragningar_rels_path_idx" ON "forfragningar_rels" USING btree ("path");
  CREATE INDEX "forfragningar_rels_underlag_id_idx" ON "forfragningar_rels" USING btree ("underlag_id");
  CREATE INDEX "underlag_updated_at_idx" ON "underlag" USING btree ("updated_at");
  CREATE INDEX "underlag_created_at_idx" ON "underlag" USING btree ("created_at");
  CREATE UNIQUE INDEX "underlag_filename_idx" ON "underlag" USING btree ("filename");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_underlag_fk" FOREIGN KEY ("underlag_id") REFERENCES "public"."underlag"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_underlag_id_idx" ON "payload_locked_documents_rels" USING btree ("underlag_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "forfragningar_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "underlag" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "forfragningar_rels" CASCADE;
  DROP TABLE "underlag" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_underlag_fk";
  
  ALTER TABLE "forfragningar" ALTER COLUMN "type" SET DATA TYPE text;
  DROP TYPE "public"."enum_forfragningar_type";
  CREATE TYPE "public"."enum_forfragningar_type" AS ENUM('contact', 'signup', 'webinar');
  ALTER TABLE "forfragningar" ALTER COLUMN "type" SET DATA TYPE "public"."enum_forfragningar_type" USING "type"::"public"."enum_forfragningar_type";
  DROP INDEX "payload_locked_documents_rels_underlag_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "underlag_id";`)
}
