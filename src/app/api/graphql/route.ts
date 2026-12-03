import { createSchema, createYoga } from "graphql-yoga";
import { GraphQLError } from "graphql";
import { prisma } from "@/utils/prisma";
import { SESSION_COOKIE, verifySessionToken, type SessionPayload } from "@/utils/session";
import { categorySchema } from "@/model/category";

// GraphQL endpoint (Unit 3: GraphQL). Minimal schema with one query and one mutation.
// The proxy already requires a session for /api/graphql; the mutation also requires ADMIN.
// Open http://localhost:3000/api/graphql in the browser (signed in) to use GraphiQL.

interface Context {
  session: SessionPayload | null;
}

const typeDefs = /* GraphQL */ `
  type Category {
    id: Int!
    name: String!
    description: String
  }

  type Product {
    id: Int!
    sku: String!
    name: String!
    price: Float!
    stock: Int!
    minStock: Int!
    lowStock: Boolean!
    category: Category!
  }

  type Query {
    "Products ordered by name. search matches name or SKU."
    products(search: String, limit: Int = 20): [Product!]!
  }

  type Mutation {
    "Creates a category. Only ADMIN users."
    createCategory(name: String!, description: String): Category!
  }
`;

const schema = createSchema<Context>({
  typeDefs,
  resolvers: {
    Query: {
      products: async (_parent, args: { search?: string | null; limit?: number | null }) => {
        const search = args.search?.trim();
        const limit = Math.min(50, Math.max(1, args.limit ?? 20));
        const products = await prisma.product.findMany({
          where: search ? { OR: [{ name: { contains: search } }, { sku: { contains: search } }] } : undefined,
          include: { category: true },
          orderBy: { name: "asc" },
          take: limit,
        });
        return products.map((p) => ({ ...p, lowStock: p.stock < p.minStock }));
      },
    },
    Mutation: {
      createCategory: async (_parent, args: { name: string; description?: string | null }, context) => {
        if (context.session?.role !== "ADMIN") {
          throw new GraphQLError("Forbidden: only administrators can create categories", {
            extensions: { code: "FORBIDDEN", http: { status: 403 } },
          });
        }

        // SEG-01: same Zod schema as the REST API.
        const parsed = categorySchema.safeParse({ name: args.name, description: args.description ?? undefined });
        if (!parsed.success) {
          throw new GraphQLError(parsed.error.issues[0]?.message ?? "Invalid data", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }

        const exists = await prisma.category.findUnique({ where: { name: parsed.data.name } });
        if (exists) {
          throw new GraphQLError("A category with this name already exists", {
            extensions: { code: "CONFLICT" },
          });
        }

        return prisma.category.create({ data: parsed.data });
      },
    },
  },
});

function readSessionCookie(request: Request): string | undefined {
  const cookieHeader = request.headers.get("cookie") ?? "";
  const match = cookieHeader.split(/;\s*/).find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return match ? decodeURIComponent(match.slice(SESSION_COOKIE.length + 1)) : undefined;
}

const yoga = createYoga<Record<string, unknown>, Context>({
  schema,
  graphqlEndpoint: "/api/graphql",
  fetchAPI: { Response },
  // SEG-06: unexpected errors are masked; only GraphQLError messages reach the client.
  maskedErrors: true,
  context: async ({ request }) => ({
    session: await verifySessionToken(readSessionCookie(request)),
  }),
});

export async function GET(request: Request) {
  return yoga.handleRequest(request, {});
}

export async function POST(request: Request) {
  return yoga.handleRequest(request, {});
}
