import express, { Request, Response } from 'express';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors());
app.use(express.json());

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  stock: number;
}

const products: Product[] = [
  {
    id: '1',
    name: 'Laptop',
    description: 'High-performance laptop',
    price: 999.99,
    category: 'Electronics',
    stock: 50,
  },
  {
    id: '2',
    name: 'Mouse',
    description: 'Wireless mouse',
    price: 29.99,
    category: 'Electronics',
    stock: 200,
  },
  {
    id: '3',
    name: 'Keyboard',
    description: 'Mechanical keyboard',
    price: 79.99,
    category: 'Electronics',
    stock: 150,
  },
];

app.get('/products', (req: Request, res: Response) => {
  const { category, minPrice, maxPrice } = req.query;
  let filteredProducts = [...products];

  if (category) {
    filteredProducts = filteredProducts.filter(p => p.category === category);
  }
  if (minPrice) {
    filteredProducts = filteredProducts.filter(p => p.price >= Number(minPrice));
  }
  if (maxPrice) {
    filteredProducts = filteredProducts.filter(p => p.price <= Number(maxPrice));
  }

  res.json({ success: true, data: filteredProducts });
});

app.get('/products/:id', (req: Request, res: Response) => {
  const product = products.find(p => p.id === req.params.id);
  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found' });
  }
  res.json({ success: true, data: product });
});

app.post('/products', (req: Request, res: Response) => {
  const { name, description, price, category, stock } = req.body;
  if (!name || !description || price === undefined) {
    return res
      .status(400)
      .json({ success: false, message: 'Name, description, and price are required' });
  }
  const newProduct: Product = {
    id: String(products.length + 1),
    name,
    description,
    price: Number(price),
    category: category || 'General',
    stock: stock || 0,
  };
  products.push(newProduct);
  res.status(201).json({ success: true, data: newProduct });
});

app.put('/products/:id', (req: Request, res: Response) => {
  const productIndex = products.findIndex(p => p.id === req.params.id);
  if (productIndex === -1) {
    return res.status(404).json({ success: false, message: 'Product not found' });
  }
  products[productIndex] = { ...products[productIndex], ...req.body };
  res.json({ success: true, data: products[productIndex] });
});

app.delete('/products/:id', (req: Request, res: Response) => {
  const productIndex = products.findIndex(p => p.id === req.params.id);
  if (productIndex === -1) {
    return res.status(404).json({ success: false, message: 'Product not found' });
  }
  products.splice(productIndex, 1);
  res.json({ success: true, message: 'Product deleted' });
});

app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'product-service' });
});

app.listen(PORT, () => {
  console.log(`Product Service running on port ${PORT}`);
});
