export type Address = {
  id: string;
  label: string;
  recipientName: string;
  recipientPhone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefaultShipping: boolean;
  isDefaultBilling: boolean;

  // Convenience aliases used in UI
  fullName?: string;      // mapped from recipientName
  phoneNumber?: string;   // mapped from recipientPhone
  addressLine?: string;   // mapped from addressLine1
  isDefault?: boolean;    // mapped from isDefaultShipping
};

export type AddressInput = {
  label: string;
  recipientName: string;
  recipientPhone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country?: string;
  isDefaultShipping?: boolean;
  isDefaultBilling?: boolean;
};
