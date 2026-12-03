import { createSchema, createYoga } from "graphql-yoga";
import { GraphQLError } from "graphql";
import { prisma } from "../../../utils/prisma";
import { getSession } from "@/utils/auth";
import type { SessionPayload } from "@/utils/session";
import { categorySchema } from "@/model/category";

interface Context extends Record<string, unknown> {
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
    products(search: String): [Product!]!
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
      products: async (_parent, args: { search?: string | null }) => {
        const search = args.search?.trim();
        const products = await prisma.product.findMany({
          include: { category: true },
          orderBy: { name: "asc" },
        });
        const normalizedSearch = search?.toLowerCase();
        const filtered = normalizedSearch
          ? products.filter(
              (product) =>
                product.name.toLowerCase().includes(normalizedSearch) ||
                product.sku.toLowerCase().includes(normalizedSearch),
            )
          : products;
        return filtered.map((product) => ({
          ...product,
          lowStock: product.stock < product.minStock,
        }));
      },
    },
    Mutation: {
      createCategory: async (
        _parent,
        args: { name: string; description?: string | null },
        context,
      ) => {
        if (context.session?.role?.toUpperCase() !== "ADMIN") {
          throw new GraphQLError("Forbidden");
        }

        const parsed = categorySchema.safeParse({
          name: args.name,
          description: args.description ?? undefined,
        });
        if (!parsed.success) {
          throw new GraphQLError(parsed.error.issues[0]?.message ?? "Invalid data");
        }

        return prisma.category.create({
          data: parsed.data,
        });
      },
    },
  },
});

const yoga = createYoga<Record<string, unknown>, Context>({
  schema,
  graphqlEndpoint: "/api/graphql",
  fetchAPI: { Response },
  graphiql: process.env.NODE_ENV === "development",
  maskedErrors: true,
  context: async () => ({
    session: await getSession(),
  }),
});

export async function GET(request: Request) {
  return yoga.handleRequest(request, {});
}

export async function POST(request: Request) {
  return yoga.handleRequest(request, {});
}
