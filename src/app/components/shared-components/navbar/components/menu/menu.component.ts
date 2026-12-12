import { Component, EventEmitter, Input, input, OnInit, Output, Signal, viewChild } from '@angular/core';
import { AuthService } from '../../../../../services/auth.service';
import { SubastasService } from '../../../../../services/subastas.service';
import { SharedService } from '../../../../../services/shared.service';
import { SignalRNotificationService } from '../../../../../services/signalrnotifications.service';
import { CommonModule } from '@angular/common';
import { SubmenuComponent } from './submenu/submenu.component';
import { NavigationEnd, Router } from '@angular/router';
import { NuevaSubastaModalComponent } from '../../../modals/nueva-subasta-modal/nueva-subasta-modal.component';
import { LocalSignalsService } from '../../../../../services/localsignals.service';
import { Usuario } from '../../../../../models/usuario-model';
import { UserService } from '../../../../../services/user.service';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-menu',
  imports: [CommonModule, SubmenuComponent, NuevaSubastaModalComponent],
  templateUrl: './menu.component.html',
  styleUrl: './menu.component.css'
})
export class MenuComponent implements OnInit {
  @Output() close = new EventEmitter<void>();
  @Output() showModalCrearSubasta = new EventEmitter<void>();
  @Input() showBack: boolean = false;
  public isLoggedIn!: Signal<boolean>;
  public usuario!: Signal<Usuario | null>;

  hiddenMenuClass = { container: 'animate__fadeIn', menu: 'animate__fadeInLeft' };;
  showHiddenMenu: boolean = false;
  showHiddenSubmenu: boolean = false;

  loginClass: string = '';
  showLoginForm: boolean = false;
  loginForm: any = { usuario: null, pass: null };

  showModalNuevaSubasta: boolean = false;
  totalNotificaciones: number = 10;
  tipoSubmenu: string = '';
  tituloSubmenu: string = '';
  submenu = viewChild(SubmenuComponent);
  fromResponsive: boolean = false;
  // opened = '';
  currentRoute: string = '';

  constructor(
    // private busquedaService: BusquedaService,
    // private router: Router, private route: ActivatedRoute,
    private signalRNotiService: SignalRNotificationService,
    private ss: SharedService,
    private subastaService: SubastasService,
    private router: Router,
    private lss: LocalSignalsService,
    // private auctionService: AuctionService,
    // private openPayService: OpenPayService,
    // private location: Location,
    private authService: AuthService,
    private userService: UserService) {
    this.isLoggedIn = this.userService.isLoggedIn;
    // this.isLoggedIn = this.authService.isLoggedIn;
    this.usuario = this.userService.currentUser;
  }

  ngOnInit(): void {
    // this.router.events
    //   .pipe(filter(event => event instanceof NavigationEnd))
    //   .subscribe((event: any) => {
    //     // .subscribe((event: NavigationEnd) => {
    //     // Guarda la URL actual
    //     this.currentRoute = event.urlAfterRedirects;
    //     console.log(this.currentRoute )
    //     // Aquí puedes hacer lógica para mostrar/ocultar elementos
    //   });
  }


  openProfilePage() {
    // this.fnToggleMenu();
    this.closeHiddenMenu();
    this.router.navigate(['/profile']);
  }

  fnToggleMenu() {
    if (this.showHiddenMenu) {
      this.closeHiddenMenu();
    } else {
      this.openHiddenMenu();
    }
  }

  toggleLoginForm() {
    if (this.showHiddenMenu) {
      this.closeHiddenMenu();
    }
    if (this.showLoginForm) {
      this.closeLoginForm();
    } else {
      this.openLoginForm();
      // this.loginForm.usuario = null;
      // this.loginForm.pass = null;
      // this.loginClass = 'animate__fadeIn';
      // this.showLoginForm = true;
    }
  }

  openLoginForm() {
    this.loginForm.usuario = null;
    this.loginForm.pass = null;
    this.loginClass = 'animate__fadeIn';
    this.showLoginForm = true;
  }

  closeLoginForm() {
    this.loginClass = 'animate__fadeOut';
    setTimeout(() => {
      this.showLoginForm = false;
      this.loginClass = '';
    }, 250);
  }

  closeHiddenMenu() {
    if (this.showHiddenSubmenu) this.closeSubmenu();
    this.hiddenMenuClass = { container: 'animate__fadeOut', menu: 'animate__fadeOutLeft' };
    setTimeout(() => {
      this.close.emit();
      // this.showHiddenMenu = false;
      // this.hiddenMenuClass = { container: '', menu: '' };
    }, 250);
  }

  openHiddenMenu() {
    this.hiddenMenuClass = { container: 'animate__fadeIn', menu: 'animate__fadeInLeft' };
    this.showHiddenMenu = true;
  }


  openSubmenu(tipo: string, titulo: string, fromResponsive?: boolean) {
    // if (this.showHiddenSubmenu) {
    this.fromResponsive = fromResponsive ?? false;
    this.tipoSubmenu = tipo;
    this.tituloSubmenu = titulo;
    this.submenu()?.closeNoEmit();
    setTimeout(() => {
      this.showHiddenSubmenu = false;
      setTimeout(() => {
        this.showHiddenSubmenu = true;
      }, 100);
    }, 100);


    // } else {
    //   this.showHiddenSubmenu = true;




    // this.tipoSubmenu = tipo;
    // this.tituloSubmenu = titulo;

  }

  openSubmenuResponsive() {
    //this.openSubmenu('SSEG', 'Subastas Seguidas');
  }

  closeSubmenu() {
    this.showHiddenSubmenu = false;
    this.tipoSubmenu = '';
  }

  backToHome() {
    this.closeHiddenMenu();
    this.router.navigate(['/home']);
  }


  openModalNuevaSubasta(): void {
    this.closeHiddenMenu();
    setTimeout(() => {
      this.showModalCrearSubasta.emit();
      // this.showModalNuevaSubasta = true;

    }, 200);
  }

  closeModalNuevaSubasta(): void {
    this.showModalNuevaSubasta = false;
  }

  logout() {
    this.closeAll();
    console.log(this.router.url)
    this.authService.logout().subscribe({
      next: (res) => {
        if (res.success) {

          this.authService.limpiarSesionLocal();
          this.userService.clear();
          if (!this.router.url || !this.router.url.includes('subasta-detalle')) {
            this.router.navigate(['/']);
          }
          // this.router.navigate(['/']);
          try {
            this.signalRNotiService.closeConnection();
          } catch (error) {
            console.log(error);
          }
        }
      },
      error: (err) => console.log(err)
    });
  }
  // logout() {
  //   this.authService.logout().subscribe({
  //     next: (res) => {
  //       console.log(res);
  //       if (res.success) {
  //         this.userService.setUser(null);
  //         try {
  //           this.signalRNotiService.closeConnection();
  //         } catch (error) {

  //         }
  //         // this.userService.setIsLoggedIn(false);
  //       }
  //     },
  //     error: (err) => {
  //       console.log(err);
  //     }
  //   });
  //   // console.log('Cerrando sesión...');
  //   // this.signalRNotiService.closeConnection();
  //   // this.authService.logout();
  //   // this.isLoggedIn() = this.authService.isLoggedIn();
  // }

  closeAll() {
    this.closeSubmenu();
    this.closeHiddenMenu();
  }

  changeCurrentTipoSubastaIndexHome(tipo: number) {
    this.lss.changeCurrentHomeIndex(tipo);
    this.closeHiddenMenu();
  }


}
