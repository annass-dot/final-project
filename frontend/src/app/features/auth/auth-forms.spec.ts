import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Login } from './login/login';
import { Register } from './register/register';
import { AuthService } from '../../core/services/auth.service';

describe('Login form', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('shows validation errors and does not call the API when the form is invalid', () => {
    const auth = TestBed.inject(AuthService);
    const spy = vi.spyOn(auth, 'signin');
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();

    fixture.componentInstance.form.setValue({ email: 'not-an-email', password: '' });
    fixture.componentInstance.submit();
    fixture.detectChanges();

    expect(spy).not.toHaveBeenCalled();
    const errors = fixture.nativeElement.querySelectorAll('.field-error');
    expect(errors.length).toBe(2);
  });

  it('signs in and sends a moderator to the staff dashboard', () => {
    const auth = TestBed.inject(AuthService);
    const router = TestBed.inject(Router);
    const nav = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    vi.spyOn(auth, 'signin').mockReturnValue(
      of({
        status: 'success',
        message: '',
        data: { accessToken: 't', user: { _id: '1', firstName: 'O', lastName: 'F', email: 'm@x.com', role: 'moderator' } },
      })
    );

    const fixture = TestBed.createComponent(Login);
    fixture.componentInstance.form.setValue({ email: 'moderator@siarhub.com', password: 'Moder@12345' });
    fixture.componentInstance.submit();

    expect(auth.signin).toHaveBeenCalledWith('moderator@siarhub.com', 'Moder@12345');
    expect(nav).toHaveBeenCalledWith('/dashboard/admin');
  });
});

describe('Register form', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Register],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('validates in real time: short password and bad phone are invalid', () => {
    const fixture = TestBed.createComponent(Register);
    const form = fixture.componentInstance.form;

    form.controls.password.setValue('short');
    form.controls.phone.setValue('abc');
    expect(form.controls.password.hasError('minlength')).toBe(true);
    expect(form.controls.phone.hasError('pattern')).toBe(true);

    form.setValue({ firstName: 'Sara', lastName: 'Ali', phone: '01012345678', email: 's@x.com', password: 'Password123' });
    expect(form.valid).toBe(true);
  });

  it('accepts letters and digits from any keyboard layout, rejects passwords missing either', () => {
    const fixture = TestBed.createComponent(Register);
    const pw = fixture.componentInstance.form.controls.password;

    for (const ok of ['zxmn1357', 'ئءةى1357', 'zxmn١٣٥٧']) {
      pw.setValue(ok);
      expect(pw.valid).toBe(true);
    }
    pw.setValue('12345678');
    expect(pw.hasError('letter')).toBe(true);
    pw.setValue('abcdefgh');
    expect(pw.hasError('digit')).toBe(true);
  });
});
