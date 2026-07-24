const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require('multer');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const makeStorage = (folder, transforms = []) =>
  new CloudinaryStorage({
    cloudinary,
    params: async (req, file) => ({
      folder: `mtiet/${folder}`,
      allowed_formats: ['jpg','jpeg','png','pdf'],
      resource_type: 'auto',
      transformation: transforms,
      public_id: `${Date.now()}_${file.originalname.replace(/[^a-zA-Z0-9.]/g,'_')}`,
    }),
  });

const uploadDoc   = multer({ storage: makeStorage('documents'), limits: { fileSize: 5*1024*1024 } });
const uploadPhoto = multer({ storage: makeStorage('photos', [{ width:400, height:400, crop:'fill' }]), limits: { fileSize: 2*1024*1024 } });
const uploadExcel = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10*1024*1024 } });

module.exports = { cloudinary, uploadDoc, uploadPhoto, uploadExcel };
