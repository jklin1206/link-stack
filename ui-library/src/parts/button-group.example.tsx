import { ButtonGroup } from '../ui/ButtonGroup';

export default function Example() {
  return (
    <ButtonGroup
      label="Order"
      actions={[
        { label: 'Edit', icon: 'edit', onPress: () => {} },
        { label: 'Copy', icon: 'copy', onPress: () => {} },
        { label: 'Print', onPress: () => {} },
      ]}
    />
  );
}

export function IconsOnly() {
  return (
    <ButtonGroup
      label="Zoom"
      actions={[
        { label: 'Zoom out', icon: 'minus', iconOnly: true, onPress: () => {} },
        { label: 'Zoom in', icon: 'add', iconOnly: true, onPress: () => {} },
      ]}
    />
  );
}
