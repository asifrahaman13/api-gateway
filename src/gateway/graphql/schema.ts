import {
  GraphQLObjectType,
  GraphQLSchema,
  GraphQLString,
  GraphQLInt,
  GraphQLFloat,
  GraphQLList,
  GraphQLNonNull,
} from 'graphql';

const UserType = new GraphQLObjectType({
  name: 'User',
  fields: () => ({
    id: { type: GraphQLString },
    name: { type: GraphQLString },
    email: { type: GraphQLString },
    role: { type: GraphQLString },
  }),
});

const ProductType = new GraphQLObjectType({
  name: 'Product',
  fields: () => ({
    id: { type: GraphQLString },
    name: { type: GraphQLString },
    description: { type: GraphQLString },
    price: { type: GraphQLFloat },
    category: { type: GraphQLString },
    stock: { type: GraphQLInt },
  }),
});

const RootQuery = new GraphQLObjectType({
  name: 'RootQueryType',
  fields: {
    hello: {
      type: GraphQLString,
      resolve: () => 'Hello from API Gateway GraphQL!',
    },
    user: {
      type: UserType,
      args: {
        id: { type: new GraphQLNonNull(GraphQLString) },
      },
      resolve: async (parent, args) => {
        const response = await fetch(`http://localhost:3001/users/${args.id}`);
        const result = await response.json();
        return result.data;
      },
    },
    users: {
      type: new GraphQLList(UserType),
      resolve: async () => {
        const response = await fetch('http://localhost:3001/users');
        const result = await response.json();
        return result.data;
      },
    },
    product: {
      type: ProductType,
      args: {
        id: { type: new GraphQLNonNull(GraphQLString) },
      },
      resolve: async (parent, args) => {
        const response = await fetch(`http://localhost:3002/products/${args.id}`);
        const result = await response.json();
        return result.data;
      },
    },
    products: {
      type: new GraphQLList(ProductType),
      args: {
        category: { type: GraphQLString },
        minPrice: { type: GraphQLFloat },
        maxPrice: { type: GraphQLFloat },
      },
      resolve: async (parent, args) => {
        const params = new URLSearchParams();
        if (args.category) params.append('category', args.category);
        if (args.minPrice) params.append('minPrice', args.minPrice.toString());
        if (args.maxPrice) params.append('maxPrice', args.maxPrice.toString());

        const url = `http://localhost:3002/products${params.toString() ? '?' + params.toString() : ''}`;
        const response = await fetch(url);
        const result = await response.json();
        return result.data;
      },
    },
  },
});

const RootMutation = new GraphQLObjectType({
  name: 'Mutation',
  fields: {
    createUser: {
      type: UserType,
      args: {
        name: { type: new GraphQLNonNull(GraphQLString) },
        email: { type: new GraphQLNonNull(GraphQLString) },
        role: { type: GraphQLString },
      },
      resolve: async (parent, args) => {
        const response = await fetch('http://localhost:3001/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(args),
        });
        const result = await response.json();
        return result.data;
      },
    },
    createProduct: {
      type: ProductType,
      args: {
        name: { type: new GraphQLNonNull(GraphQLString) },
        description: { type: new GraphQLNonNull(GraphQLString) },
        price: { type: new GraphQLNonNull(GraphQLFloat) },
        category: { type: GraphQLString },
        stock: { type: GraphQLInt },
      },
      resolve: async (parent, args) => {
        const response = await fetch('http://localhost:3002/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(args),
        });
        const result = await response.json();
        return result.data;
      },
    },
  },
});

export const schema = new GraphQLSchema({
  query: RootQuery,
  mutation: RootMutation,
});
