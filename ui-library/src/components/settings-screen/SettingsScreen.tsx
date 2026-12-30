'use client';
import type { ReactNode } from 'react';
import { AppFrame, type AppFrameProps } from '../app-frame/AppFrame';
import { SaveBar, type SaveBarProps } from '../save-bar/SaveBar';
import { Tabs } from '../tabs/Tabs';
import { TopBar } from '../top-bar/TopBar';
import './SettingsScreen.css';

export type SettingsScreenProps = {
  menu: AppFrameProps['menu'];
  title?: string;
  /** Each page holds one or more `SettingsRows`, or a block such as `PermissionTable`. */
  pages: {
    id: string;
    label: string;
    content: ReactNode;
    /** For a page of fields that are saved together. Without it, each setting saves at once. */
    save?: SaveBarProps;
  }[];
  current: string;
  onOpen: (id: string) => void;
};

export function SettingsScreen({
  menu,
  title = 'Settings',
  pages,
  current,
  onOpen,
}: SettingsScreenProps) {
  return (
    <AppFrame menu={menu}>
      <div className="part-settings-page">
        <TopBar title={title} />
        <Tabs
          label={title}
          value={current}
          onChange={onOpen}
          tabs={pages.map(({ id, label, content, save }) => ({
            id,
            label,
            content: (
              <div className="part-settings-body">
                {content}
                {save && <SaveBar {...save} />}
              </div>
            ),
          }))}
        />
      </div>
    </AppFrame>
  );
}
