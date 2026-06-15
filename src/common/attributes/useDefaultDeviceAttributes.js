import { useMemo } from 'react';

export default (t) => useMemo(() => ({
  istallationDate: {
    name: t('attributeDeviceInstallationDate'),
    type: 'string',
  },
  chessesNumber: {
    name: t('attrubuteDeviceChessesNumber'),
    type: 'string',
  },
  engineNumber: {
    name: t('attrubuteDeviceEngineNumber'),
    type: 'string',
  },
  CNICNumber: {
    name: t('attrubuteDeviceCNICNumber'),
    type: 'string',
  },
  secondContactNumber: {
    name: t('attrubuteDeviceSecondContactNumber'),
    type: 'string',
  },
  thirdContactNumber: {
    name: t('attrubuteDeviceThirdContactNumber'),
    type: 'string',
  },
  locationPassword: {
    name: t('attrubuteDeviceLocationPassword'),
    type: 'string',
  },
  annualFee: {
    name: t('attrubuteDeviceAnnualFee'),
    type: 'string',
  },
  updateMessageInterval: {
    name: t('attrubuteUpdateMessageInterval'),
    type: 'number',
  },
}), [t]);
