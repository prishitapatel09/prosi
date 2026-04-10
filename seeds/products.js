module.exports = [
  {
    name: 'Wireless Bluetooth Headphones',
    sku: 'ELEC-WBH-001',
    price: 79.99,
    category: 'electronics',
    description: 'High-quality wireless headphones with noise cancellation',
    stock: { quantity: 150, lowThreshold: 20 },
  },
  {
    name: 'USB-C Fast Charger',
    sku: 'ELEC-UFC-002',
    price: 29.99,
    category: 'electronics',
    description: '65W GaN fast charger with multiple ports',
    stock: { quantity: 300, lowThreshold: 50 },
  },
  {
    name: 'Cotton Crew T-Shirt',
    sku: 'CLTH-CCT-001',
    price: 24.99,
    category: 'clothing',
    description: 'Premium cotton crew neck t-shirt',
    stock: { quantity: 500, lowThreshold: 100 },
  },
  {
    name: 'Running Shoes Pro',
    sku: 'SHOE-RSP-001',
    price: 129.99,
    category: 'footwear',
    description: 'Lightweight running shoes with gel cushioning',
    stock: { quantity: 80, lowThreshold: 15 },
  },
  {
    name: 'Stainless Steel Water Bottle',
    sku: 'HOME-SSW-001',
    price: 19.99,
    category: 'home',
    description: 'Insulated 32oz water bottle',
    stock: { quantity: 5, lowThreshold: 10 },  // intentionally low for testing
  },
];
