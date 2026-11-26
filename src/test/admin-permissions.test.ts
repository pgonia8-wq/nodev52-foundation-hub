import { describe, expect, it } from 'vitest';
import { canAdmin, validCapabilities } from '../../backend/admin/permissions';
describe('Fase 07 permisos administrativos', () => {
  it('propietario con MFA administra empleados y proveedores', () => {
    expect(canAdmin('owner', true, 'aal2', [], 'staff')).toBe(true);
    expect(canAdmin('owner', true, 'aal2', [], 'providers')).toBe(true);
  });
  it('empleado sin delegación no administra modelos', () => {
    expect(canAdmin('employee', true, 'aal2', ['academia'], 'providers')).toBe(false);
    expect(canAdmin('employee', true, 'aal2', ['academia'], 'academia')).toBe(true);
  });
  it('estudiante y tutor nunca acceden aunque envíen permisos', () => {
    expect(canAdmin('student', true, 'aal2', ['control'], 'control')).toBe(false);
    expect(canAdmin('guardian', true, 'aal2', ['control'], 'control')).toBe(false);
  });
  it('MFA es obligatorio', () => { expect(canAdmin('owner', true, 'aal1', [], 'audit')).toBe(false); });
  it('revocación niega acceso incluso con MFA y permisos anteriores', () => { expect(canAdmin('employee', false, 'aal2', ['audit'], 'audit')).toBe(false); });
  it('empleado no delega ni se eleva a propietario', () => { expect(canAdmin('employee', true, 'aal2', ['staff'], 'staff')).toBe(false); });
  it('solo acepta permisos conocidos y no duplicados', () => {
    expect(validCapabilities(['academia', 'safety'])).toBe(true);
    expect(validCapabilities(['superadmin'])).toBe(false);
    expect(validCapabilities(['audit', 'audit'])).toBe(false);
  });
});