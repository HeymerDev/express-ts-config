import type { CreationOptional, InferAttributes, InferCreationAttributes } from 'sequelize';
import { Column, DataType, Default, Model, PrimaryKey, Table } from 'sequelize-typescript';

/** Table `__table__`. Register it in `src/db/models/index.ts` and change it with a migration. */
@Table({ tableName: '__table__', underscored: true })
export class __Singular__Model extends Model<
  InferAttributes<__Singular__Model>,
  InferCreationAttributes<__Singular__Model>
> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  declare id: CreationOptional<string>;

  @Column({ type: DataType.TEXT, allowNull: false })
  declare name: string;

  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}
