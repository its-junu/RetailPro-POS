import { Sequelize, DataTypes, Model } from 'sequelize';
import path from 'path';

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(process.cwd(), 'database.sqlite'),
  logging: false,
});

// Models
export class User extends Model {
  public id!: number;
  public email!: string;
  public password!: string;
  public role!: 'Admin' | 'Salesperson' | 'Accountant';
  public name!: string;
  public moduleAccess!: string; // JSON string of accessible modules
}

User.init({
  email: { type: DataTypes.STRING, unique: true, allowNull: false },
  password: { type: DataTypes.STRING, allowNull: false },
  role: { type: DataTypes.ENUM('Admin', 'Salesperson', 'Accountant'), defaultValue: 'Salesperson' },
  name: { type: DataTypes.STRING, allowNull: false },
  moduleAccess: { type: DataTypes.TEXT, defaultValue: '["dashboard", "pos"]' }
}, { sequelize, modelName: 'user' });

export class Product extends Model {
  public id!: number;
  public name!: string;
  public sku!: string;
  public category!: string;
  public price!: number;
  public cost!: number;
  public stock!: number;
  public alertThreshold!: number;
  public image?: string; // Base64 or URL
}

Product.init({
  name: { type: DataTypes.STRING, allowNull: false },
  sku: { type: DataTypes.STRING, unique: true },
  category: { type: DataTypes.STRING },
  price: { type: DataTypes.FLOAT, allowNull: false },
  cost: { type: DataTypes.FLOAT },
  stock: { type: DataTypes.INTEGER, defaultValue: 0 },
  alertThreshold: { type: DataTypes.INTEGER, defaultValue: 10 },
  image: { type: DataTypes.TEXT }
}, { sequelize, modelName: 'product' });

export class Order extends Model {
  public id!: number;
  public userId!: number;
  public total!: number;
  public subtotal!: number;
  public tax!: number;
  public discount!: number;
  public items!: string; // JSON
  public createdAt!: Date;
}

Order.init({
  userId: { type: DataTypes.INTEGER },
  total: { type: DataTypes.FLOAT, allowNull: false },
  subtotal: { type: DataTypes.FLOAT, defaultValue: 0 },
  tax: { type: DataTypes.FLOAT, defaultValue: 0 },
  discount: { type: DataTypes.FLOAT, defaultValue: 0 },
  items: { type: DataTypes.TEXT } // Store as JSON string
}, { sequelize, modelName: 'order' });

export class Ledger extends Model {
  public id!: number;
  public userId!: number;
  public amount!: number;
  public type!: 'Income' | 'Expense';
  public category!: string;
  public note!: string;
  public date!: Date;
}

Ledger.init({
  userId: { type: DataTypes.INTEGER },
  amount: { type: DataTypes.FLOAT, allowNull: false },
  type: { type: DataTypes.ENUM('Income', 'Expense'), allowNull: false },
  category: { type: DataTypes.STRING },
  note: { type: DataTypes.STRING },
  date: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { sequelize, modelName: 'ledger' });

export class Note extends Model {
  public id!: number;
  public userId!: number;
  public content!: string;
  public reminderDate!: Date;
  public isCompleted!: boolean;
}

Note.init({
  userId: { type: DataTypes.INTEGER },
  content: { type: DataTypes.TEXT, allowNull: false },
  reminderDate: { type: DataTypes.DATE },
  isCompleted: { type: DataTypes.BOOLEAN, defaultValue: false }
}, { sequelize, modelName: 'note' });

export { sequelize };
