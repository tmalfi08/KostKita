const { Penghuni, Kamar, Property, sequelize } = require('../models');

const getOwnerScope = (user) => (user.role === 'SUPER_ADMIN' ? {} : { owner_id: user.id });

const getAllPenghuni = async (req, res) => {
  try {
    const list = await Penghuni.findAll({
      where: getOwnerScope(req.user),
      include: [
        { model: Kamar, as: 'kamar', attributes: ['id', 'nomor_kamar', 'lantai', 'harga_bulanan', 'status'] },
        { model: Property, as: 'property', attributes: ['id', 'name'] },
      ],
      order: [['id', 'ASC']],
    });
    return res.json(list);
  } catch (error) {
    console.error('Error fetching penghuni:', error);
    return res.status(500).json({ message: 'Gagal mengambil data penghuni', error: error.message });
  }
};

const createPenghuni = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { nama, no_hp, alamat, kamar_id, tanggal_masuk } = req.body;

    if (!nama || !nama.trim()) {
      await t.rollback();
      return res.status(400).json({ message: 'Nama penghuni wajib diisi!' });
    }
    if (!no_hp || !no_hp.trim()) {
      await t.rollback();
      return res.status(400).json({ message: 'Nomor HP wajib diisi!' });
    }
    if (!kamar_id) {
      await t.rollback();
      return res.status(400).json({ message: 'Kamar wajib dipilih!' });
    }
    if (!tanggal_masuk) {
      await t.rollback();
      return res.status(400).json({ message: 'Tanggal masuk wajib diisi!' });
    }

    const targetKamar = await Kamar.findByPk(kamar_id, { transaction: t });
    if (!targetKamar) {
      await t.rollback();
      return res.status(404).json({ message: 'Kamar tidak ditemukan!' });
    }
    if (req.user.role === 'ADMIN' && targetKamar.owner_id && targetKamar.owner_id !== req.user.id) {
      await t.rollback();
      return res.status(403).json({ message: 'Anda tidak memiliki akses ke kamar ini!' });
    }
    if (['Terisi', 'OCCUPIED', 'RESERVED'].includes(targetKamar.status)) {
      await t.rollback();
      return res.status(400).json({ message: 'Kamar ini sudah terisi atau sedang dipesan!' });
    }

    const newPenghuni = await Penghuni.create({
      property_id: targetKamar.property_id,
      owner_id: targetKamar.owner_id || req.user.id,
      nama: nama.trim(),
      no_hp: no_hp.trim(),
      alamat: alamat ? alamat.trim() : '',
      kamar_id,
      tanggal_masuk,
    }, { transaction: t });

    await targetKamar.update({ status: 'Terisi' }, { transaction: t });
    await t.commit();

    const result = await Penghuni.findByPk(newPenghuni.id, {
      include: [{ model: Kamar, as: 'kamar' }],
    });

    return res.status(201).json({ message: 'Penghuni berhasil ditambahkan', data: result });
  } catch (error) {
    await t.rollback();
    console.error('Error creating penghuni:', error);
    return res.status(500).json({ message: 'Gagal menambah penghuni', error: error.message });
  }
};

const updatePenghuni = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { nama, no_hp, alamat, kamar_id, tanggal_masuk } = req.body;

    const penghuni = await Penghuni.findByPk(id, { transaction: t });
    if (!penghuni) {
      await t.rollback();
      return res.status(404).json({ message: 'Penghuni tidak ditemukan' });
    }
    if (req.user.role === 'ADMIN' && penghuni.owner_id && penghuni.owner_id !== req.user.id) {
      await t.rollback();
      return res.status(403).json({ message: 'Anda tidak memiliki akses mengubah penghuni ini!' });
    }

    if (!nama || !nama.trim()) {
      await t.rollback();
      return res.status(400).json({ message: 'Nama penghuni wajib diisi!' });
    }
    if (!no_hp || !no_hp.trim()) {
      await t.rollback();
      return res.status(400).json({ message: 'Nomor HP wajib diisi!' });
    }
    if (!kamar_id) {
      await t.rollback();
      return res.status(400).json({ message: 'Kamar wajib dipilih!' });
    }
    if (!tanggal_masuk) {
      await t.rollback();
      return res.status(400).json({ message: 'Tanggal masuk wajib diisi!' });
    }

    const oldKamarId = penghuni.kamar_id;
    const newKamarId = parseInt(kamar_id, 10);
    let newPropertyId = penghuni.property_id;

    if (oldKamarId !== newKamarId) {
      const newKamar = await Kamar.findByPk(newKamarId, { transaction: t });
      if (!newKamar) {
        await t.rollback();
        return res.status(404).json({ message: 'Kamar baru tidak ditemukan!' });
      }
      if (req.user.role === 'ADMIN' && newKamar.owner_id && newKamar.owner_id !== req.user.id) {
        await t.rollback();
        return res.status(403).json({ message: 'Anda tidak memiliki akses ke kamar baru ini!' });
      }
      if (['Terisi', 'OCCUPIED'].includes(newKamar.status)) {
        await t.rollback();
        return res.status(400).json({ message: 'Kamar baru yang dipilih sudah terisi!' });
      }

      if (oldKamarId) {
        const oldKamar = await Kamar.findByPk(oldKamarId, { transaction: t });
        if (oldKamar) {
          await oldKamar.update({ status: 'Tersedia' }, { transaction: t });
        }
      }

      await newKamar.update({ status: 'Terisi' }, { transaction: t });
      newPropertyId = newKamar.property_id;
    }

    await penghuni.update({
      property_id: newPropertyId,
      nama: nama.trim(),
      no_hp: no_hp.trim(),
      alamat: alamat ? alamat.trim() : '',
      kamar_id: newKamarId,
      tanggal_masuk,
    }, { transaction: t });

    await t.commit();

    const result = await Penghuni.findByPk(id, {
      include: [{ model: Kamar, as: 'kamar' }],
    });

    return res.json({ message: 'Data penghuni berhasil diperbarui', data: result });
  } catch (error) {
    await t.rollback();
    console.error('Error updating penghuni:', error);
    return res.status(500).json({ message: 'Gagal mengubah data penghuni', error: error.message });
  }
};

const deletePenghuni = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const penghuni = await Penghuni.findByPk(id, { transaction: t });
    if (!penghuni) {
      await t.rollback();
      return res.status(404).json({ message: 'Penghuni tidak ditemukan' });
    }
    if (req.user.role === 'ADMIN' && penghuni.owner_id && penghuni.owner_id !== req.user.id) {
      await t.rollback();
      return res.status(403).json({ message: 'Anda tidak memiliki akses menghapus penghuni ini!' });
    }

    const kamarId = penghuni.kamar_id;
    await penghuni.destroy({ transaction: t });

    if (kamarId) {
      const kamar = await Kamar.findByPk(kamarId, { transaction: t });
      if (kamar) {
        await kamar.update({ status: 'Tersedia' }, { transaction: t });
      }
    }

    await t.commit();
    return res.json({ message: 'Penghuni berhasil dihapus dan status kamar kembali Tersedia' });
  } catch (error) {
    await t.rollback();
    console.error('Error deleting penghuni:', error);
    return res.status(500).json({ message: 'Gagal menghapus penghuni', error: error.message });
  }
};

module.exports = {
  getAllPenghuni,
  createPenghuni,
  updatePenghuni,
  deletePenghuni,
};
