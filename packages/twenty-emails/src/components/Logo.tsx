import { type I18n } from '@lingui/core';
import { Img } from 'react-email';

const logoStyle = {
  marginBottom: '40px',
};

type LogoProps = {
  i18n: I18n;
};

export const Logo = ({ i18n }: LogoProps) => {
  return (
    <Img
      src="https://raw.githubusercontent.com/Deeven-Seru/vigilant/main/packages/twenty-front/public/images/icons/android/android-launchericon-192-192.png"
      alt={i18n._('Vigilant logo')}
      width="40"
      height="40"
      style={logoStyle}
    />
  );
};
