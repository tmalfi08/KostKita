const { Op } = require('sequelize');
const {
  Property,
  Kamar,
  Facility,
  PropertyImage,
  PropertyRule,
  User,
  sequelize,
} = require('../models');
const { logActivity, notifySuperAdmins } = require('../utils/auditLogger');

const makeSlug = (name) => {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
  return `${base}-${Date.now().toString(36).slice(-4)}`;
};

const listFacilities = async (req, res) => {
  try {
    const facilities = await Facility.findAll({ order: [['category', 'ASC'], ['name', 'ASC']] });
    return res.json(facilities);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat fasilitas', error: error.message });
  }
};

// PUBLIC MARKETPLACE: list published & non-archived properties
const listPublicProperties = async (req, res) => {
  try {
    const {
      search,
      city,
      district,
      min_price,
      max_price,
      property_type,
      gender_type,
      available_only,
      sort,
    } = req.query;

    const where = {
      status: 'PUBLISHED',
      is_archived: false,
    };

    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search.trim()}%` } },
        { city: { [Op.like]: `%${search.trim()}%` } },
        { district: { [Op.like]: `%${search.trim()}%` } },
        { address: { [Op.like]: `%${search.trim()}%` } },
      ];
    }
    if (city) where.city = { [Op.like]: `%${city.trim()}%` };
    if (district) where.district = { [Op.like]: `%${district.trim()}%` };
    if (property_type) where.property_type = property_type;
    if (gender_type) where.gender_type = gender_type;
    if (min_price || max_price) {
      where.starting_price = {};
      if (min_price) where.starting_price[Op.gte] = parseInt(min_price, 10);
      if (max_price) where.starting_price[Op.lte] = parseInt(max_price, 10);
    }

    let order = [['createdAt', 'DESC']];
    if (sort === 'price_asc') order = [['starting_price', 'ASC']];
    else if (sort === 'price_desc') order = [['starting_price', 'DESC']];

    const properties = await Property.findAll({
      where,
      include: [
        { model: Facility, as: 'facilities', through: { attributes: [] } },
        { model: PropertyImage, as: 'images' },
        { model: Kamar, as: 'rooms', attributes: ['id', 'nomor_kamar', 'harga_bulanan', 'status'] },
        { model: User, as: 'owner', attributes: ['id', 'full_name', 'business_name', 'phone'] },
      ],
      order,
    });

    let result = properties.map((p) => {
      const plain = p.toJSON();
      const availableRooms = (plain.rooms || []).filter((r) => ['Tersedia', 'AVAILABLE'].includes(r.status)).length;
      return { ...plain, available_rooms_count: availableRooms };
    });

    if (available_only === 'true') {
      result = result.filter((p) => p.available_rooms_count > 0);
    }

    return res.json(result);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat daftar kos', error: error.message });
  }
};

// PUBLIC MARKETPLACE: single property detail
const getPublicPropertyDetail = async (req, res) => {
  try {
    const { idOrSlug } = req.params;
    const isNumeric = /^\d+$/.test(idOrSlug);
    const where = isNumeric ? { id: parseInt(idOrSlug, 10) } : { slug: idOrSlug };

    const property = await Property.findOne({
      where,
      include: [
        { model: Facility, as: 'facilities', through: { attributes: [] } },
        { model: PropertyImage, as: 'images' },
        { model: PropertyRule, as: 'ruleItems' },
        { model: Kamar, as: 'rooms' },
        { model: User, as: 'owner', attributes: ['id', 'full_name', 'business_name', 'phone', 'email'] },
      ],
    });

    if (!property || (property.status !== 'PUBLISHED' && (!req.user || (req.user.role !== 'SUPER_ADMIN' && req.user.id !== property.owner_id)))) {
      return res.status(404).json({ message: 'Properti kos tidak ditemukan atau belum dipublikasikan.' });
    }

    return res.json(property);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat detail properti', error: error.message });
  }
};

// ADMIN: list own properties
const listMyProperties = async (req, res) => {
  try {
    const where = req.user.role === 'SUPER_ADMIN' ? {} : { owner_id: req.user.id };
    const properties = await Property.findAll({
      where,
      include: [
        { model: Facility, as: 'facilities', through: { attributes: [] } },
        { model: PropertyImage, as: 'images' },
        { model: Kamar, as: 'rooms', attributes: ['id', 'nomor_kamar', 'status', 'harga_bulanan'] },
      ],
      order: [['createdAt', 'DESC']],
    });
    return res.json(properties);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat properti Anda', error: error.message });
  }
};

// ADMIN: create property
const createProperty = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const {
      name,
      description,
      address,
      province,
      city,
      district,
      subdistrict,
      postal_code,
      latitude,
      longitude,
      property_type,
      gender_type,
      starting_price,
      rules,
      contact_phone,
      contact_name,
      facility_ids,
      submit_for_review,
    } = req.body;

    if (!name || !address || !city) {
      await t.rollback();
      return res.status(400).json({ message: 'Nama kos, alamat lengkap, dan kota wajib diisi!' });
    }

    const mainImageFile = req.files?.main_image?.[0];
    const mainImageUrl = mainImageFile ? `/uploads/properties/${mainImageFile.filename}` : null;

    const initialStatus = submit_for_review === 'true' || submit_for_review === true ? 'PENDING_REVIEW' : 'DRAFT';

    const property = await Property.create({
      owner_id: req.user.id,
      name: name.trim(),
      slug: makeSlug(name),
      description: description ? description.trim() : null,
      address: address.trim(),
      province: province ? province.trim() : null,
      city: city.trim(),
      district: district ? district.trim() : null,
      subdistrict: subdistrict ? subdistrict.trim() : null,
      postal_code: postal_code ? postal_code.trim() : null,
      latitude: latitude ? parseFloat(latitude) : null,
      longitude: longitude ? parseFloat(longitude) : null,
      property_type: property_type || 'Kos Eksklusif',
      gender_type: gender_type || 'CAMPUR',
      starting_price: starting_price ? parseInt(starting_price, 10) : 0,
      main_image: mainImageUrl,
      rules: rules ? rules.trim() : null,
      contact_phone: contact_phone ? contact_phone.trim() : req.user.phone,
      contact_name: contact_name ? contact_name.trim() : req.user.full_name,
      status: initialStatus,
    }, { transaction: t });

    if (mainImageUrl) {
      await PropertyImage.create({
        property_id: property.id,
        image_url: mainImageUrl,
        is_primary: true,
      }, { transaction: t });
    }

    const galleryFiles = req.files?.gallery || [];
    for (const f of galleryFiles) {
      await PropertyImage.create({
        property_id: property.id,
        image_url: `/uploads/properties/${f.filename}`,
        is_primary: false,
      }, { transaction: t });
    }

    if (facility_ids) {
      const ids = Array.isArray(facility_ids)
        ? facility_ids
        : String(facility_ids).split(',').map((x) => parseInt(x.trim(), 10)).filter(Boolean);
      if (ids.length > 0) {
        await property.setFacilities(ids, { transaction: t });
      }
    }

    await t.commit();

    if (initialStatus === 'PENDING_REVIEW') {
      await notifySuperAdmins({
        title: 'Properti Baru Menunggu Moderasi',
        message: `${req.user.full_name || req.user.username} mengajukan publikasi "${property.name}".`,
        type: 'MODERATION',
        link: '/super-admin/properti',
      });
    }

    await logActivity({
      userId: req.user.id,
      action: 'CREATE_PROPERTY',
      entityType: 'Property',
      entityId: property.id,
      req,
    });

    return res.status(201).json({ message: 'Properti berhasil dibuat', data: property });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({ message: 'Gagal membuat properti', error: error.message });
  }
};

// ADMIN: update own property
const updateProperty = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const property = await Property.findByPk(req.params.id, { transaction: t });
    if (!property) {
      await t.rollback();
      return res.status(404).json({ message: 'Properti tidak ditemukan.' });
    }
    if (req.user.role === 'ADMIN' && property.owner_id !== req.user.id) {
      await t.rollback();
      return res.status(403).json({ message: 'Anda tidak memiliki akses mengubah properti ini.' });
    }

    const {
      name, description, address, province, city, district, subdistrict, postal_code,
      latitude, longitude, property_type, gender_type, starting_price, rules,
      contact_phone, contact_name, facility_ids,
    } = req.body;

    const mainImageFile = req.files?.main_image?.[0];
    const mainImageUrl = mainImageFile ? `/uploads/properties/${mainImageFile.filename}` : property.main_image;

    await property.update({
      ...(name ? { name: name.trim() } : {}),
      ...(description !== undefined ? { description } : {}),
      ...(address ? { address: address.trim() } : {}),
      ...(province !== undefined ? { province } : {}),
      ...(city ? { city: city.trim() } : {}),
      ...(district !== undefined ? { district } : {}),
      ...(subdistrict !== undefined ? { subdistrict } : {}),
      ...(postal_code !== undefined ? { postal_code } : {}),
      ...(latitude !== undefined ? { latitude: latitude ? parseFloat(latitude) : null } : {}),
      ...(longitude !== undefined ? { longitude: longitude ? parseFloat(longitude) : null } : {}),
      ...(property_type ? { property_type } : {}),
      ...(gender_type ? { gender_type } : {}),
      ...(starting_price !== undefined ? { starting_price: parseInt(starting_price, 10) || 0 } : {}),
      main_image: mainImageUrl,
      ...(rules !== undefined ? { rules } : {}),
      ...(contact_phone !== undefined ? { contact_phone } : {}),
      ...(contact_name !== undefined ? { contact_name } : {}),
    }, { transaction: t });

    if (facility_ids !== undefined) {
      const ids = Array.isArray(facility_ids)
        ? facility_ids
        : String(facility_ids).split(',').map((x) => parseInt(x.trim(), 10)).filter(Boolean);
      await property.setFacilities(ids, { transaction: t });
    }

    await t.commit();
    return res.json({ message: 'Properti berhasil diperbarui', data: property });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({ message: 'Gagal memperbarui properti', error: error.message });
  }
};

const submitPropertyForReview = async (req, res) => {
  try {
    const property = await Property.findByPk(req.params.id);
    if (!property) return res.status(404).json({ message: 'Properti tidak ditemukan.' });
    if (req.user.role === 'ADMIN' && property.owner_id !== req.user.id) {
      return res.status(403).json({ message: 'Akses ditolak.' });
    }

    await property.update({ status: 'PENDING_REVIEW', rejection_reason: null });
    await notifySuperAdmins({
      title: 'Pengajuan Moderasi Properti',
      message: `Properti "${property.name}" menunggu persetujuan publikasi.`,
      type: 'MODERATION',
      link: '/super-admin/properti',
    });

    return res.json({ message: 'Properti diajukan untuk moderasi Super Admin.', data: property });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal mengajukan properti', error: error.message });
  }
};

const toggleArchiveProperty = async (req, res) => {
  try {
    const property = await Property.findByPk(req.params.id);
    if (!property) return res.status(404).json({ message: 'Properti tidak ditemukan.' });
    if (req.user.role === 'ADMIN' && property.owner_id !== req.user.id) {
      return res.status(403).json({ message: 'Akses ditolak.' });
    }
    await property.update({ is_archived: !property.is_archived });
    return res.json({
      message: property.is_archived ? 'Properti diarsipkan.' : 'Properti diaktifkan dari arsip.',
      data: property,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal mengubah status arsip', error: error.message });
  }
};

const deleteProperty = async (req, res) => {
  try {
    const property = await Property.findByPk(req.params.id);
    if (!property) return res.status(404).json({ message: 'Properti tidak ditemukan.' });
    if (req.user.role === 'ADMIN' && property.owner_id !== req.user.id) {
      return res.status(403).json({ message: 'Akses ditolak.' });
    }

    const occupiedRooms = await Kamar.count({
      where: { property_id: property.id, status: ['Terisi', 'OCCUPIED', 'RESERVED'] },
    });
    if (occupiedRooms > 0) {
      return res.status(400).json({ message: 'Properti tidak dapat dihapus karena masih memiliki kamar terisi/dipesan.' });
    }

    await property.destroy();
    return res.json({ message: 'Properti berhasil dihapus secara aman.' });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal menghapus properti', error: error.message });
  }
};

module.exports = {
  listFacilities,
  listPublicProperties,
  getPublicPropertyDetail,
  listMyProperties,
  createProperty,
  updateProperty,
  submitPropertyForReview,
  toggleArchiveProperty,
  deleteProperty,
};
