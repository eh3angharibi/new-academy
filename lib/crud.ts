import "server-only";
import type { ZodType } from "zod";
import { requireAccess, type AccessRule } from "./access";
import { diffForAudit, logAdminChange } from "./audit";
import type { CurrentUser } from "./auth/session";
import { notFound } from "./errors";
import { created, handle, ok, parseBody } from "./http";

/** Service contract a resource implements; scope checks live inside the service. */
export type CrudService<C, U, Row extends { id: string }> = {
  list(user: CurrentUser, query: URLSearchParams): Promise<Row[]>;
  get(user: CurrentUser, id: string): Promise<Row | null>;
  create(user: CurrentUser, data: C): Promise<Row>;
  update(user: CurrentUser, id: string, data: U): Promise<Row>;
  remove(user: CurrentUser, id: string): Promise<void>;
};

export type CrudConfig<C, U, Row extends { id: string }> = {
  /** Audit resource key, e.g. "users". */
  resource: string;
  /** Persian singular label, e.g. «کاربر». */
  label: string;
  read: AccessRule;
  write?: AccessRule;
  createSchema: ZodType<C>;
  updateSchema: ZodType<U>;
  service: CrudService<C, U, Row>;
  /** Short human summary of a row for the audit log. */
  summary: (row: Row) => string;
};

type IdCtx = { params: Promise<{ id: string }> };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function idFrom(ctx: IdCtx): Promise<string> {
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) throw notFound();
  return id;
}

/**
 * Builds list/create/detail/update/delete route handlers with access control, zod
 * validation, audit logging and Persian error mapping (409 for duplicates / used rows).
 */
export function crudRoutes<C, U, Row extends { id: string }>(cfg: CrudConfig<C, U, Row>) {
  const write = cfg.write ?? cfg.read;
  const audit = (user: CurrentUser, action: "create" | "update" | "delete", row: Row, metadata?: object) =>
    logAdminChange({
      actor: user,
      action,
      resource: cfg.resource,
      resourceId: row.id,
      summary: cfg.summary(row),
      metadata: metadata as never,
    });

  const collection = {
    GET: handle(async (req: Request) => {
      const user = await requireAccess(req, cfg.read);
      const items = await cfg.service.list(user, new URL(req.url).searchParams);
      return ok({ items });
    }),
    POST: handle(async (req: Request) => {
      const user = await requireAccess(req, write);
      const data = await parseBody(req, cfg.createSchema);
      const item = await cfg.service.create(user, data);
      await audit(user, "create", item);
      return created({ message: `${cfg.label} با موفقیت ایجاد شد`, item });
    }),
  };

  const item = {
    GET: handle(async (req: Request, ctx: IdCtx) => {
      const user = await requireAccess(req, cfg.read);
      const row = await cfg.service.get(user, await idFrom(ctx));
      if (!row) throw notFound();
      return ok({ item: row });
    }),
    PUT: handle(async (req: Request, ctx: IdCtx) => {
      const user = await requireAccess(req, write);
      const id = await idFrom(ctx);
      const before = await cfg.service.get(user, id);
      if (!before) throw notFound();
      const data = await parseBody(req, cfg.updateSchema);
      const row = await cfg.service.update(user, id, data);
      await audit(user, "update", row, {
        changes: diffForAudit(before as Record<string, unknown>, row as Record<string, unknown>),
      });
      return ok({ message: "تغییرات با موفقیت ذخیره شد", item: row });
    }),
    DELETE: handle(async (req: Request, ctx: IdCtx) => {
      const user = await requireAccess(req, write);
      const id = await idFrom(ctx);
      const before = await cfg.service.get(user, id);
      if (!before) throw notFound();
      await cfg.service.remove(user, id);
      await audit(user, "delete", before);
      return ok({ message: `${cfg.label} حذف شد` });
    }),
  };

  return { collection, item };
}
