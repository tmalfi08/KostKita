const { Kamar, Penghuni, Property } = require('../models');
const { Op } = require('sequelize');

const getOwnerScope = (user) => (user.role === 'SUPER_ADMIN' ? {} : { owner_id: user.id });

const getAllKamar = async (req, res) => {
  try {
    const { property_id, status, search, sort } = req.query;
    const where = { ...getOwnerScope(req.user) };

    if (property_id) where.property_id = property_id;
    if (status) where.status = status;
    if (search) where.nomor_kamar = { [Op.like]: `%${search.trim()}%` };

    let order = [['id', 'ASC']];
    if (sort === 'price_asc') order = [['harga_bulanan', 'ASC']];
    else if (sort === 'price_desc') order = [['harga_bulanan', 'DESC']];
    else if (sort === 'newest') order = [['createdAt', 'DESC']];

    const kamarList = await Kamar.findAll({
      where,
      include: [{ model: Property, as: 'property', attributes: ['id', 'name', 'city'] }],
      order,
    });
    return res.json(kamarList);
  } catch (error) {
    console.error('Error fetching kamar:', error);
    return res.status(500).json({ message: 'Gagal mengambil data kamar', error: error.message });
  }
};

const createKamar = async (req, res) => {
  try {
    const { nomor_kamar, lantai, harga_bulanan, harga_tahunan, luas_kamar, keterangan, status, property_id } = req.body;

    if (!nomor_kamar || lantai === undefined || lantai === '' || !harga_bulanan) {
      return res.status(400).json({ message: 'Nomor kamar, lantai, dan harga bulanan wajib diisi!' });
    }
    if (isNaN(lantai) || parseInt(lantai, 10) < 1) {
      return res.status(400).json({ message: 'Lantai harus berupa angka minimal 1!' });
    }
    if (isNaN(harga_bulanan) || parseInt(harga_bulanan, 10) <= 0) {
      return res.status(400).json({ message: 'Harga bulanan harus berupa angka lebih dari 0!' });
    }

    let targetPropertyId = property_id ? parseInt(property_id, 10) : null;
    if (targetPropertyId) {
      const prop = await Property.findByPk(targetPropertyId);
      if (!prop) return res.status(404).json({ message: 'Properti tidak ditemukan!' });
      if (req.user.role === 'ADMIN' && prop.owner_id !== req.user.id) {
        return res.status(403).json({ message: 'Anda tidak memiliki akses ke properti ini!' });
      }
    } else {
      const defaultProp = await Property.findOne({ where: { owner_id: req.user.id }, order: [['id', 'ASC']] });
      if (defaultProp) targetPropertyId = defaultProp.id;
    }

    const duplicate = await Kamar.findOne({
      where: {
        owner_id: req.user.id,
        property_id: targetPropertyId,
        nomor_kamar: nomor_kamar.trim(),
      },
    });
    if (duplicate) {
      return res.status(409).json({ message: `Kamar ${nomor_kamar.trim()} sudah ada pada properti ini!` });
    }

    const newKamar = await Kamar.create({
      property_id: targetPropertyId,
      owner_id: req.user.id,
      nomor_kamar: nomor_kamar.trim(),
      lantai: parseInt(lantai, 10),
      luas_kamar: luas_kamar ? luas_kamar.trim() : null,
      harga_bulanan: parseInt(harga_bulanan, 10),
      harga_tahunan: harga_tahunan ? parseInt(harga_tahunan, 10) : null,
      keterangan: keterangan ? keterangan.trim() : null,
      status: status || 'Tersedia',
    });

    return res.status(201).json({ message: 'Kamar berhasil ditambahkan', data: newKamar });
  } catch (error) {
    console.error('Error creating kamar:', error);
    return res.status(500).json({ message: 'Gagal menambah kamar', error: error.message });
  }
};

const updateKamar = async (req, res) => {
  try {
    const { id } = req.params;
    const { nomor_kamar, lantai, harga_bulanan, harga_tahunan, luas_kamar, keterangan, status, property_id } = req.body;

    const kamar = await Kamar.findByPk(id);
    if (!kamar) {
      return res.status(404).json({ message: 'Kamar tidak ditemukan' });
    }
    if (req.user.role === 'ADMIN' && kamar.owner_id && kamar.owner_id !== req.user.id) {
      return res.status(403).json({ message: 'Anda tidak memiliki akses mengubah kamar ini!' });
    }

    if (!nomor_kamar || lantai === undefined || lantai === '' || !harga_bulanan) {
      return res.status(400).json({ message: 'Nomor kamar, lantai, dan harga bulanan wajib diisi!' });
    }
    if (isNaN(lantai) || parseInt(lantai, 10) < 1) {
      return res.status(400).json({ message: 'Lantai harus berupa angka minimal 1!' });
    }
    if (isNaN(harga_bulanan) || parseInt(harga_bulanan, 10) <= 0) {
      return res.status(400).json({ message: 'Harga bulanan harus berupa angka lebih dari 0!' });
    }

    await kamar.update({
      property_id: property_id ? parseInt(property_id, 10) : kamar.property_id,
      nomor_kamar: nomor_kamar.trim(),
      lantai: parseInt(lantai, 10),
      luas_kamar: luas_kamar !== undefined ? luas_kamar : kamar.luas_kamar,
      harga_bulanan: parseInt(harga_bulanan, 10),
      harga_tahunan: harga_tahunan !== undefined ? (harga_tahunan ? parseInt(harga_tahunan, 10) : null) : kamar.harga_tahunan,
      keterangan: keterangan !== undefined ? keterangan : kamar.keterangan,
      status: status || kamar.status,
    });

    return res.json({ message: 'Data kamar berhasil diperbarui', data: kamar });
  } catch (error) {
    console.error('Error updating kamar:', error);
    return res.status(500).json({ message: 'Gagal mengubah data kamar', error: error.message });
  }
};

const deleteKamar = async (req, res) => {
  try {
    const { id } = req.params;
    const kamar = await Kamar.findByPk(id);
    if (!kamar) {
      return res.status(404).json({ message: 'Kamar tidak ditemukan' });
    }
    if (req.user.role === 'ADMIN' && kamar.owner_id && kamar.owner_id !== req.user.id) {
      return res.status(403).json({ message: 'Anda tidak memiliki akses menghapus kamar ini!' });
    }

    const occupied = await Penghuni.findOne({ where: { kamar_id: id } });
    if (occupied) {
      return res.status(400).json({ message: 'Kamar tidak dapat dihapus karena masih ada penghuni!' });
    }

    await kamar.destroy();
    return res.json({ message: 'Kamar berhasil dihapus' });
  } catch (error) {
    console.error('Error deleting kamar:', error);
    return res.status(500).json({ message: 'Gagal menghapus kamar', error: error.message });
  }
};

module.exports = {
  getAllKamar,
  createKamar,
  updateKamar,
  deleteKamar,
};
