// backend/models/User.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const roles = ['admin', 'accountant', 'sales'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: roles, default: 'sales' },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

// Hash le mot de passe avant la sauvegarde
userSchema.pre('save', async function (next) {
  if (!this.isModified('passwordHash')) return next();
  if (this.passwordHash && this.passwordHash.startsWith('$2')) return next();
  const salt = await bcrypt.genSalt(12);
  this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
  next();
});

// Hash lors des updates findOneAndUpdate
userSchema.pre('findOneAndUpdate', async function (next) {
  const update = this.getUpdate();
  if (!update) return next();

  const extractPassword = (obj) => {
    if (!obj) return undefined;
    if (typeof obj.passwordHash === 'string') return { holder: obj, key: 'passwordHash', value: obj.passwordHash };
    if (obj.$set && typeof obj.$set.passwordHash === 'string') return { holder: obj.$set, key: 'passwordHash', value: obj.$set.passwordHash };
    return undefined;
  };

  const target = extractPassword(update);
  if (!target) return next();

  if (target.value.startsWith('$2')) return next();
  const salt = await bcrypt.genSalt(12);
  target.holder[target.key] = await bcrypt.hash(target.value, salt);
  next();
});

// Compare mot de passe
userSchema.methods.comparePassword = async function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

userSchema.statics.hashPassword = async function (plain) {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(plain, salt);
};

userSchema.set('toJSON', {
  versionKey: false,
  transform: (_, ret) => {
    delete ret.passwordHash;
    return ret;
  },
});

userSchema.set('toObject', {
  versionKey: false,
  transform: (_, ret) => {
    delete ret.passwordHash;
    return ret;
  },
});

const User = mongoose.model('User', userSchema);
User.roles = roles;

module.exports = User;
