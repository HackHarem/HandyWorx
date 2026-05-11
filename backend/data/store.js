import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';

// --- Users (SQL) ---

export async function getUsers() {
  const result = await query(
    `SELECT Id, Email, PasswordHash, FullName, Phone, Role, IsActive, AvatarUrl, CreatedAt, UpdatedAt
     FROM dbo.Users
     ORDER BY CreatedAt DESC`
  );
  return result.recordset;
}

export async function getUserById(id) {
  const result = await query(
    `SELECT Id, Email, PasswordHash, FullName, Phone, Role, IsActive, AvatarUrl, CreatedAt, UpdatedAt
     FROM dbo.Users
     WHERE Id = @id`,
    { id }
  );
  return result.recordset[0] || null;
}

export async function getUserByEmail(email) {
  const e = (email || '').trim().toLowerCase();
  const result = await query(
    `SELECT Id, Email, PasswordHash, FullName, Phone, Role, IsActive, AvatarUrl, CreatedAt, UpdatedAt
     FROM dbo.Users
     WHERE LOWER(Email) = @email`,
    { email: e }
  );
  return result.recordset[0] || null;
}

export async function createUser({ email, passwordHash, fullName, phone, role }) {
  const result = await query(
    `INSERT INTO dbo.Users (Email, PasswordHash, FullName, Phone, Role, IsActive)
     OUTPUT INSERTED.Id, INSERTED.Email, INSERTED.PasswordHash, INSERTED.FullName,
            INSERTED.Phone, INSERTED.Role, INSERTED.IsActive, INSERTED.AvatarUrl,
            INSERTED.CreatedAt, INSERTED.UpdatedAt
     VALUES (@email, @passwordHash, @fullName, @phone, @role, 1)`,
    {
      email: (email || '').trim().toLowerCase(),
      passwordHash,
      fullName: (fullName || '').trim(),
      phone: (phone || '').trim() || null,
      role,
    }
  );
  return result.recordset[0];
}

export async function updateUser(id, updates) {
  const fields = [];
  const params = { id };

  if (updates.fullName !== undefined) {
    fields.push('FullName = @fullName');
    params.fullName = updates.fullName.trim();
  }
  if (updates.phone !== undefined) {
    fields.push('Phone = @phone');
    params.phone = updates.phone ? updates.phone.trim() : null;
  }
  if (updates.role !== undefined) {
    fields.push('Role = @role');
    params.role = updates.role;
  }
  if (updates.isActive !== undefined) {
    fields.push('IsActive = @isActive');
    params.isActive = updates.isActive ? 1 : 0;
  }
  if (updates.passwordHash !== undefined) {
    fields.push('PasswordHash = @passwordHash');
    params.passwordHash = updates.passwordHash;
  }
  if (updates.avatarUrl !== undefined) {
    fields.push('AvatarUrl = @avatarUrl');
    params.avatarUrl = updates.avatarUrl || null;
  }

  if (fields.length === 0) {
    const existing = await getUserById(id);
    return existing;
  }

  fields.push('UpdatedAt = SYSUTCDATETIME()');

  await query(
    `UPDATE dbo.Users
     SET ${fields.join(', ')}
     WHERE Id = @id`,
    params
  );

  return getUserById(id);
}

export async function deleteUser(id) {
  const result = await query(
    `DELETE FROM dbo.Users
     WHERE Id = @id`,
    { id }
  );
  return result.rowsAffected[0] > 0;
}

// --- Service provider profile (SQL) ---

function mapProfileRow(row) {
  if (!row) return null;
  let workPhotos = [];
  if (row.WorkPhotosJson) {
    try {
      workPhotos = JSON.parse(row.WorkPhotosJson);
    } catch {
      workPhotos = [];
    }
  }
  const location =
    row.LocationLat != null && row.LocationLng != null
      ? {
          lat: Number(row.LocationLat),
          lng: Number(row.LocationLng),
          address: row.LocationAddress || null,
        }
      : null;

  return {
    BusinessName: row.BusinessName,
    Bio: row.Bio,
    ServiceArea: row.ServiceArea,
    Location: location,
    WorkPhotos: workPhotos,
  };
}

export async function getProviderProfile(userId) {
  const result = await query(
    `SELECT UserId, BusinessName, Bio, ServiceArea,
            LocationLat, LocationLng, LocationAddress, WorkPhotosJson
     FROM dbo.ServiceProviderProfiles
     WHERE UserId = @userId`,
    { userId }
  );
  return mapProfileRow(result.recordset[0]);
}

export async function setProviderProfile(
  userId,
  { businessName, bio, serviceArea, location, workPhotos, addWorkPhoto, removeWorkPhoto } = {}
) {
  const existingResult = await query(
    `SELECT UserId, BusinessName, Bio, ServiceArea,
            LocationLat, LocationLng, LocationAddress, WorkPhotosJson
     FROM dbo.ServiceProviderProfiles
     WHERE UserId = @userId`,
    { userId }
  );
  const existing = mapProfileRow(existingResult.recordset[0]) || {
    BusinessName: null,
    Bio: null,
    ServiceArea: null,
    Location: null,
    WorkPhotos: [],
  };

  const profile = { ...existing };

  if (businessName !== undefined) profile.BusinessName = businessName != null ? String(businessName).trim() : null;
  if (bio !== undefined) profile.Bio = bio != null ? String(bio).trim() : null;
  if (serviceArea !== undefined) profile.ServiceArea = serviceArea != null ? String(serviceArea).trim() : null;
  if (location !== undefined) {
    profile.Location =
      location && location.lat != null && location.lng != null
        ? {
            lat: Number(location.lat),
            lng: Number(location.lng),
            address: location.address != null ? String(location.address).trim() : null,
          }
        : null;
  }
  if (workPhotos !== undefined && Array.isArray(workPhotos)) {
    profile.WorkPhotos = workPhotos;
  }
  if (addWorkPhoto) {
    profile.WorkPhotos = [...(profile.WorkPhotos || []), addWorkPhoto];
  }
  if (removeWorkPhoto != null) {
    profile.WorkPhotos = (profile.WorkPhotos || []).filter((url) => url !== removeWorkPhoto);
  }

  const workPhotosJson = JSON.stringify(profile.WorkPhotos || []);
  const locationLat = profile.Location?.lat ?? null;
  const locationLng = profile.Location?.lng ?? null;
  const locationAddress = profile.Location?.address ?? null;

  if (existingResult.recordset.length === 0) {
    await query(
      `INSERT INTO dbo.ServiceProviderProfiles
       (UserId, BusinessName, Bio, ServiceArea, LocationLat, LocationLng, LocationAddress, WorkPhotosJson)
       VALUES (@userId, @businessName, @bio, @serviceArea, @lat, @lng, @address, @photos)`,
      {
        userId,
        businessName: profile.BusinessName,
        bio: profile.Bio,
        serviceArea: profile.ServiceArea,
        lat: locationLat,
        lng: locationLng,
        address: locationAddress,
        photos: workPhotosJson,
      }
    );
  } else {
    await query(
      `UPDATE dbo.ServiceProviderProfiles
       SET BusinessName = @businessName,
           Bio = @bio,
           ServiceArea = @serviceArea,
           LocationLat = @lat,
           LocationLng = @lng,
           LocationAddress = @address,
           WorkPhotosJson = @photos
       WHERE UserId = @userId`,
      {
        userId,
        businessName: profile.BusinessName,
        bio: profile.Bio,
        serviceArea: profile.ServiceArea,
        lat: locationLat,
        lng: locationLng,
        address: locationAddress,
        photos: workPhotosJson,
      }
    );
  }

  return profile;
}

// --- Services (SQL) ---

export async function getServicesPublic() {
  const result = await query(
    `SELECT s.Id,
            s.Name,
            s.Description,
            s.Category,
            s.Price,
            s.ProviderUserId,
            u.FullName AS ProviderName,
            u.Email AS ProviderEmail,
            u.Phone AS ProviderPhone,
            u.AvatarUrl AS ProviderAvatarUrl,
            p.BusinessName,
            p.Bio,
            p.ServiceArea,
            p.LocationLat,
            p.LocationLng,
            p.LocationAddress,
            p.WorkPhotosJson
     FROM dbo.Services s
     INNER JOIN dbo.Users u ON u.Id = s.ProviderUserId AND u.IsActive = 1
     LEFT JOIN dbo.ServiceProviderProfiles p ON p.UserId = s.ProviderUserId
     WHERE s.IsActive = 1`
  );

  return result.recordset
    .map((row) => {
      const profile = mapProfileRow(row);
      return {
        Id: row.Id,
        Name: row.Name,
        Description: row.Description,
        Category: row.Category,
        Price: Number(row.Price),
        ProviderUserId: row.ProviderUserId,
        ProviderName: row.ProviderName,
        ProviderEmail: row.ProviderEmail,
        ProviderPhone: row.ProviderPhone,
        ProviderAvatarUrl: row.ProviderAvatarUrl ?? null,
        BusinessName: profile?.BusinessName ?? null,
        Bio: profile?.Bio ?? null,
        ServiceArea: profile?.ServiceArea ?? null,
        Location: profile?.Location ?? null,
      };
    })
    .sort(
      (a, b) =>
        (a.Category || '').localeCompare(b.Category || '') || (a.Name || '').localeCompare(b.Name || '')
    );
}

export async function getProvidersPublic() {
  const result = await query(
    `SELECT u.Id,
            u.FullName,
            u.Email,
            u.Phone,
            u.AvatarUrl,
            p.BusinessName,
            p.Bio,
            p.ServiceArea,
            p.LocationLat,
            p.LocationLng,
            p.LocationAddress,
            p.WorkPhotosJson
     FROM dbo.Users u
     LEFT JOIN dbo.ServiceProviderProfiles p ON p.UserId = u.Id
     WHERE u.Role = 'ServiceProvider' AND u.IsActive = 1`
  );

  const servicesResult = await query(
    `SELECT Id, ProviderUserId, Name, Category, Price
     FROM dbo.Services
     WHERE IsActive = 1`
  );

  const servicesByProvider = new Map();
  for (const s of servicesResult.recordset) {
    const arr = servicesByProvider.get(s.ProviderUserId) || [];
    arr.push({ name: s.Name, category: s.Category, price: Number(s.Price) });
    servicesByProvider.set(s.ProviderUserId, arr);
  }

  return result.recordset.map((row) => {
    const profile = mapProfileRow(row);
    return {
      Id: row.Id,
      FullName: row.FullName,
      Email: row.Email,
      Phone: row.Phone,
      AvatarUrl: row.AvatarUrl ?? null,
      BusinessName: profile?.BusinessName ?? null,
      Bio: profile?.Bio ?? null,
      ServiceArea: profile?.ServiceArea ?? null,
      Location: profile?.Location ?? null,
      WorkPhotos: profile?.WorkPhotos ?? [],
      services: servicesByProvider.get(row.Id) || [],
    };
  });
}

export async function getServicesByProvider(userId) {
  const result = await query(
    `SELECT Id, ProviderUserId, Name, Description, Category, Price, IsActive, CreatedAt, UpdatedAt
     FROM dbo.Services
     WHERE ProviderUserId = @userId
     ORDER BY Name`,
    { userId }
  );
  return result.recordset.map((row) => ({
    ...row,
    Price: Number(row.Price),
  }));
}

export async function getServiceById(id) {
  const result = await query(
    `SELECT Id, ProviderUserId, Name, Description, Category, Price, IsActive, CreatedAt, UpdatedAt
     FROM dbo.Services
     WHERE Id = @id`,
    { id }
  );
  const row = result.recordset[0];
  return row ? { ...row, Price: Number(row.Price) } : null;
}

export async function createService({ providerUserId, name, description, category, price }) {
  const result = await query(
    `INSERT INTO dbo.Services
       (ProviderUserId, Name, Description, Category, Price, IsActive)
     OUTPUT INSERTED.*
     VALUES (@providerUserId, @name, @description, @category, @price, 1)`,
    {
      providerUserId,
      name: (name || '').trim(),
      description: (description || '').trim() || null,
      category: (category || '').trim() || null,
      price: Number(price),
    }
  );
  const row = result.recordset[0];
  return { ...row, Price: Number(row.Price) };
}

export async function updateService(id, updates) {
  const fields = [];
  const params = { id };

  if (updates.name !== undefined) {
    fields.push('Name = @name');
    params.name = updates.name.trim();
  }
  if (updates.description !== undefined) {
    fields.push('Description = @description');
    params.description = updates.description?.trim() || null;
  }
  if (updates.category !== undefined) {
    fields.push('Category = @category');
    params.category = updates.category?.trim() || null;
  }
  if (updates.price !== undefined) {
    fields.push('Price = @price');
    params.price = Number(updates.price);
  }
  if (updates.isActive !== undefined) {
    fields.push('IsActive = @isActive');
    params.isActive = updates.isActive ? 1 : 0;
  }
  if (updates.providerUserId !== undefined) {
    fields.push('ProviderUserId = @providerUserId');
    params.providerUserId = updates.providerUserId;
  }

  if (fields.length === 0) {
    return getServiceById(id);
  }

  fields.push('UpdatedAt = SYSUTCDATETIME()');

  await query(
    `UPDATE dbo.Services
     SET ${fields.join(', ')}
     WHERE Id = @id`,
    params
  );

  return getServiceById(id);
}

export async function deleteService(id) {
  const result = await query(
    `DELETE FROM dbo.Services
     WHERE Id = @id`,
    { id }
  );
  return result.rowsAffected[0] > 0;
}

export async function getServicesAdmin() {
  const result = await query(
    `SELECT s.Id,
            s.ProviderUserId,
            s.Name,
            s.Description,
            s.Category,
            s.Price,
            s.IsActive,
            s.CreatedAt,
            s.UpdatedAt,
            u.FullName AS ProviderName,
            u.Email AS ProviderEmail
     FROM dbo.Services s
     INNER JOIN dbo.Users u ON u.Id = s.ProviderUserId
     ORDER BY s.CreatedAt DESC`
  );
  return result.recordset.map((row) => ({
    ...row,
    Price: Number(row.Price),
  }));
}

// --- Complaints (SQL) ---

export async function getComplaints() {
  const result = await query(
    `SELECT c.Id,
            c.ClientUserId,
            c.ContactName,
            c.ContactEmail,
            c.ContactPhone,
            c.Subject,
            c.Message,
            c.Status,
            c.CreatedAt,
            c.UpdatedAt,
            u.Id AS ClientAccountId,
            u.Email AS ClientAccountEmail,
            u.FullName AS ClientAccountFullName,
            u.Phone AS ClientAccountPhone
     FROM dbo.Complaints c
     LEFT JOIN dbo.Users u ON u.Id = c.ClientUserId
     ORDER BY c.CreatedAt DESC`
  );

  return result.recordset.map((row) => ({
    Id: row.Id,
    ClientUserId: row.ClientUserId,
    ContactName: row.ContactName,
    ContactEmail: row.ContactEmail,
    ContactPhone: row.ContactPhone,
    Subject: row.Subject,
    Message: row.Message,
    Status: row.Status,
    CreatedAt: row.CreatedAt,
    UpdatedAt: row.UpdatedAt,
    clientAccount: row.ClientAccountId
      ? {
          Id: row.ClientAccountId,
          Email: row.ClientAccountEmail,
          FullName: row.ClientAccountFullName,
          Phone: row.ClientAccountPhone,
        }
      : null,
  }));
}

export async function getComplaintById(id) {
  const result = await query(
    `SELECT Id, ClientUserId, ContactName, ContactEmail, ContactPhone,
            Subject, Message, Status, CreatedAt, UpdatedAt
     FROM dbo.Complaints
     WHERE Id = @id`,
    { id }
  );
  return result.recordset[0] || null;
}

export async function createComplaint({
  clientUserId,
  contactName,
  contactEmail,
  contactPhone,
  subject,
  message,
}) {
  const result = await query(
    `INSERT INTO dbo.Complaints
       (ClientUserId, ContactName, ContactEmail, ContactPhone, Subject, Message, Status)
     OUTPUT INSERTED.*
     VALUES (@clientUserId, @contactName, @contactEmail, @contactPhone, @subject, @message, 'Open')`,
    {
      clientUserId: clientUserId ?? null,
      contactName: (contactName || '').trim(),
      contactEmail: (contactEmail || '').trim(),
      contactPhone: (contactPhone || '').trim() || null,
      subject: (subject || '').trim(),
      message: (message || '').trim(),
    }
  );
  return result.recordset[0];
}

export async function updateComplaintStatus(id, status) {
  await query(
    `UPDATE dbo.Complaints
     SET Status = @status,
         UpdatedAt = SYSUTCDATETIME()
     WHERE Id = @id`,
    { id, status }
  );
  return getComplaintById(id);
}

// --- Seed admin user (SQL) ---

export async function seedAdmin() {
  const existing = await query(`SELECT TOP 1 Id FROM dbo.Users`);
  if (existing.recordset.length > 0) {
    return;
  }

  const hash = await bcrypt.hash('Admin@123', 10);
  await createUser({
    email: 'admin@handyworx.com',
    passwordHash: hash,
    fullName: 'System Admin',
    phone: null,
    role: 'Admin',
  });
  console.log('SQL store: seeded admin (admin@handyworx.com / Admin@123)');
}

