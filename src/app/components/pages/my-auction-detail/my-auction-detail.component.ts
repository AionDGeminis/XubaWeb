import { Component, computed, ElementRef, Inject, Renderer2, Signal, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { ToastrService } from 'ngx-toastr';

import { CommonModule, DatePipe, DOCUMENT } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { DetalleSubasta, Subasta } from '../../../models/subasta.model';
import { SignalRService } from '../../../services/signalr.service';
import { AuthService } from '../../../services/auth.service';
import { SubastasService } from '../../../services/subastas.service';
import { SharedService } from '../../../services/shared.service';
import { AuctionService } from '../../../services/auction.service';
import { Usuario } from '../../../models/usuario-model';
import { LoaderComponent } from '../../shared-components/loader/loader.component';
import { AuctionStatus } from '../../../../enums/auction-estatus.enum';
import { ReclamoEstatus, ReclamoEstatusCve } from '../../../../enums/reclamo-status.enum';
import { ReclamoSubestatus, ReclamoSubestatusCve } from '../../../../enums/reclamo-subestatus.enum';
import { SignalRChatService } from '../../../services/signalrchat.service';
import { FullscreenModalComponent } from '../../shared-components/modals/fullscreen-modal/fullscreen-modal.component';
import { CotizacionPaqueteriaModel } from '../../../models/cotizacion-model';
import { PaymentComponent } from '../../shared-components/modals/payment/payment.component';
import { UserService } from '../../../services/user.service';

@Component({
  selector: 'app-my-auction-detail',
  imports: [CommonModule, FormsModule, LoaderComponent, FullscreenModalComponent, PaymentComponent],
  templateUrl: './my-auction-detail.component.html',
  styleUrl: './my-auction-detail.component.css'
})
export class MyAuctionDetailComponent {
  subasta: Subasta | any = {};
  ganadorInfo: any = {};
  impuestos = 0;
  comisionXuba = 0;
  gananciaTotal = 0;
  iva = 0;
  isr = 0;
  listaEstatus: any[] = [];
  loading = false;
  mostrarModalVistas = false;
  listaVistas: any[] = [];
  mostrarModalOfertas = false;
  listaOfertas: any[] = [];
  textoLoading = '';
  indexCurrentImage: number = 0;
  listaImagenes: any[] = [];
  mostrarGaleria = false;
  listaHistorial: any[] = [];
  listaHistorialDHL: any[] = [];
  imagenSeleccionada = 0;
  ultimasVistas: any[] = [];
  paginaVistas = 1;
  tamanoPaginaVistas = 10;
  listaComisiones: any[] = [];
  paginaOfertas = 1;
  totalRegistrosOfertas = 0;
  hayMasOfertas = true;
  entregaSucursal = false;
  totalRegistrosVistas = 0;
  mostrarModalContraoferta = false;
  mostrarModalFinalizar = false;
  montoContraoferta = 0;
  mostrarModalCancelar = false;
  motivoCancelacion = '';
  minCaracteres = 30;
  subastaCancelada = false;
  estatusActual: any = {};
  mostrarModalGuiaEnvio = false;
  guiaEnvioUrl: SafeResourceUrl | null = null;

  indexTab: number = 0;
  noDataList: string = '';
  get estatusDHLActual(): any {
    return this.listaHistorialDHL?.length
      ? this.listaHistorialDHL[0]
      : null;
  }
  currentEstatus: any = {};
  private intervalId: any;
  public usuario!: Signal<Usuario | null>;
  public isLoggedIn!: Signal<boolean>;
  hasPermiso: boolean = false;
  isModalOpen: any = { etiqueta: false, nuevaOferta: false, pago: false, viewer: false, detalleReclamo: false };
  oferta2nd: boolean = false;
  nuevaOfertaModel: any = { oferta: null, confirmarOferta: null }

  // ===== RECLAMO
  informacionReclamo: any = {};
  conversacion: any[] = [];
  newReclamoMessage: string = '';
  newMessageClass = '';
  classNavigateImg = '';
  sendingMessage: boolean = false;
  idConexionChat: number = -1;
  subestatus = ReclamoSubestatusCve.EsperaGuiaVendedor;
  imagesPreview: any[] = [];
  sendingImages: boolean = false;
  listaDireccionesEntrega: any[] = [];
  miDireccionEntrega: any;
  listaTiposEnvio: any[] = [];
  tipoEnvioSeleccionado: any = null;
  precioEnvio: number = 0;
  totalPago: number = 0;
  condicionesAceptadas: boolean = false;
  confirmarCondicion: boolean = false;
  dataParamsAfter3DSAuth: any = {};
  tipoUsuarioPayment: string = 'vendedor';
  // imagesPreview: any[] = [];
  fullScreenImages: any[] = [];
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;

  constructor(private route: ActivatedRoute,
    private router: Router,
    private signalRService: SignalRService,
    private authService: AuthService,
    private userService: UserService,
    private subastasService: SubastasService,
    // private renderer: Renderer2,
    private toastr: ToastrService,
    private ss: SharedService,
    private auctionService: AuctionService,
    private renderer: Renderer2,
    private signalRChatService: SignalRChatService,
    @Inject(DOCUMENT) private document: Document,
    private sanitizer: DomSanitizer
  ) {
    const id = +this.route.snapshot.paramMap.get('id')!;
    this.usuario = this.userService.currentUser;
    this.isLoggedIn = this.userService.isLoggedIn
    // console.log(id)
    // this.usuario = this.authService.currentUser;
    // this.isLoggedIn = computed(() => !!this.usuario());

    if (this.isLoggedIn()) {
      this.getComisionesUsuario(0);
    }

    this.getInitialData(id);
  }

  getEstatusClave(idEstatus: number) {
    return
  }



  getInitialData(IdSubasta: number) {
    this.loading = true;

    this.subastasService.ConsultarDetalleSeguimientoId(IdSubasta).subscribe({
      next: async (sub: any) => {
        console.log(sub);
        this.loading = false;
        this.subasta = sub;
        this.setDataParamsAfter3DS();
        let _listaHistorial = this.getFormatHistorialEstatus(sub.historialEstatus);
        console.log(_listaHistorial)
        // this.listaHistorial = sub.historialEstatus ?? [];
        // this.listaHistorial.sort((a: any, b: any) =>
        //   new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
        // );
        // let indexEnviado = this.listaHistorial.findIndex(x => x.idEstatus === AuctionStatus.Enviado);
        // if (indexEnviado !== -1 && this.subasta.numGuia) {
        //   let historialDhl = await this.getSeguimientoDHL(this.subasta.numGuia);
        //   this.listaHistorial.splice(indexEnviado, 0, ...historialDhl);
        // }
        this.listaHistorial = await this.getMergeListHistorial(_listaHistorial, this.subasta.numGuia);
        console.log(this.listaHistorial)
        this.currentEstatus = this.listaHistorial[0];
        if (this.currentEstatus.idEstatus == AuctionStatus.Reclamo) {
          this.getReclamoInfo();

        }
        this.subasta.remaining = this.tiempoStringASegundos(sub.tiempoVence);
        clearInterval(this.intervalId);
        this.setGanadorInfo(sub);
        if (this.subasta.remaining > 0) {
          this.setTimerV2();
        }
        this.listaImagenes = sub.imagenesSubasta || [];
        this.listaOfertas = sub.ultimasOfertas || [];
        this.listaVistas = sub.ultimasVistas || [];
        this.calcularGanancia();
        // this.usuario! = this.authService.currentUser;



        // const historialDHLGuardado = this.listaHistorial.filter(
        //   (x: any) => x.tipo === 'DHL'
        // );
        // this.subasta = sub;
        // console.log('Motivo:', this.subasta.motivoCanclacion?.motivoCancelacion);
        // // Siempre cargar el historial de la subasta
        // this.listaHistorial = (sub.historialEstatus || []).filter((item: any) => {
        //   return item.estatus !== '' && item.estatus !== 'Enviado';
        // });
        // this.listaHistorial.push(...historialDHLGuardado);
        // this.estatusActual = this.listaHistorial.find(
        //   x => x.idEstatus === this.subasta.idEstatus
        // );

        // this.listaHistorial.sort((a: any, b: any) =>
        //   new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
        // );

        // // Si está Enviado o Entregado, agregar los eventos de DHL
        // const posicion = this.listaHistorial.findIndex(item => item.idEstatus === 13);
        // console.log("posicion idestatus " + posicion)
        // if ((sub.idEstatus == 13 || sub.idEstatus == 1023) && sub.guiaEnvio && sub.guiaEnvio !== 'Guía no disponible') {

        //   this.cargarSeguimientoDHL(sub.numGuia, posicion);
        //   this.listaHistorial.sort((a: any, b: any) =>
        //     new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
        //   );

        // }
        // this.subasta.remaining = this.tiempoStringASegundos(sub.tiempoVence);

        // // Detener un contador anterior
        // clearInterval(this.intervalId);
        // // Iniciar contador si aún hay tiempo
        // if (this.subasta.remaining > 0) {
        //   this.setTimerV2();
        // }
        // this.listaImagenes = sub.imagenesSubasta || [];
        // console.log('Historial:', this.listaHistorial);
        // this.listaOfertas = sub.ultimasOfertas || [];

        // this.listaVistas = sub.ultimasVistas || [];

        // this.ganadorInfo = {
        //   nombre: sub.ganador,
        //   apuesta: sub.precioFinal,
        //   imgPerfil: sub.imgPerfilGanador,
        //   estatus: sub.estatus,
        //   claveEstatus: sub.idEstatus
        // };

        // this.subasta.estatus = sub.estatus;

        // this.calcularGanancia();
        // const usuario = this.authService.currentUser();

        // if (usuario) {
        //   this.getComisionesUsuario(usuario.id);
        // }

      }

    });
  }

  setDataParamsAfter3DS() {
    let redirectTo = `my-subasta-detalle/${this.subasta!.id}`;
    this.dataParamsAfter3DSAuth = { idc: 0, tu: 'vendedor', rt: redirectTo, mtap: false, process: 'payment-guide-return' }
  }

  getFormatHistorialEstatus(hitorialEstatus: any[]) {
    if (!hitorialEstatus) return [];
    hitorialEstatus.sort((a: any, b: any) =>
      new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
    );
    return hitorialEstatus;
  }

  async getMergeListHistorial(historial: any[], numGuia: string) {
    this.loading = true;
    console.log('intentar merge')
    let indexEnviado = historial.findIndex(x => x.idEstatus === AuctionStatus.Enviado);
    console.log(indexEnviado)
    if (indexEnviado !== -1 && numGuia) {
      console.log('obteniendo seguimiento dhl')
      let historialDhl = await this.getSeguimientoDHL(numGuia);
      console.log(historialDhl);
      historial.splice(indexEnviado, 0, ...historialDhl);
    }
    console.log(historial)
    this.loading = false;
    return historial;
  }

  setGanadorInfo(subasta: any) {
    this.ganadorInfo = {
      nombre: subasta.ganador,
      apuesta: subasta.precioFinal,
      imgPerfil: subasta.imgPerfilGanador,
      estatus: subasta.estatus,
      claveEstatus: subasta.idEstatus
    };
  }

  getDireccionesEntrega(idUsuario: number, tipo: string) {
    this.subastasService.GetDireccionesUsuario(idUsuario, tipo).subscribe({
      next: (response: any) => {
        // console.log(response);
        this.listaDireccionesEntrega = response;
        this.miDireccionEntrega = this.listaDireccionesEntrega.length > 0 ? this.listaDireccionesEntrega.find((direccion: any) => direccion.predeterminada) : null;
        if (this.miDireccionEntrega && this.miDireccionEntrega !== null && this.miDireccionEntrega !== undefined) {
          this.calcularPrecios();
        }
      },
      error: (error: any) => {
        console.error('Error fetching addresses:', error);
      }
    }
    );
  }

  getCurrentTipoOferta() {
    return this.ganadorInfo.ofertas && this.ganadorInfo.ofertas.length > 0 ? this.ganadorInfo.ofertas[this.ganadorInfo.ofertas.length - 1].tipoUsuario : '';
  }

  // getDetalleSubasta(IdSubasta: number) {
  //   this.loading = true;
  //   this.subastasService.ConsultarDetalleSeguimientoId(IdSubasta).subscribe({
  //     next: (sub: any) => {
  //       console.log("Subasta detalle: ");
  //       console.log(sub);
  //       this.subasta = sub;
  //       this.loading = false;
  //     },
  //     error: (err) => {
  //       console.error(err);
  //       this.loading = false;
  //     }
  //   })
  // }
  changeTipoEnvio() {
    this.precioEnvio = this.tipoEnvioSeleccionado?.precio || 0;
    this.totalPago = this.precioEnvio;
    // this.totalPago = this.precioEnvio + this.subasta!.apuesta;
  }

  async setNoReturnItem() {
    let reclamo = { idReclamo: this.informacionReclamo.id, idEstatus: ReclamoEstatus.Reembolso, idSubEstatus: ReclamoSubestatus.ReembolsoSinRetorno }
    let r = await this.ss.showConfirmMessage('¿Desea proceder con el reembolso al cliente sin reenvio del producto?');
    if (r) {
      this.loading = true;
      this.subastasService.changeReclamoEstatus(reclamo).subscribe({
        next: (res) => {
          console.log(res);
          this.loading = false;
          this.setCloseModal('detalleReclamo');
          this.getInitialData(this.subasta!.id);
          this.ss.showNotification('success', 'Reclamo actualizado');
        },
        error: (err) => {
          this.loading = false;
        }
      })
    }
  }

  getReclamoInfo() {
    this.subastasService.getInfoDetalleReclamo(this.subasta!.id).subscribe({
      next: (reclamoInfo: any) => {
        this.informacionReclamo = reclamoInfo;
        this.dataParamsAfter3DSAuth.idc = this.informacionReclamo.id;
        console.log('Reclamo:');
        console.log(this.informacionReclamo);
        if (this.informacionReclamo.idEstatus === ReclamoEstatus.EnProceso) {
          // this.subasta!.estatus = 'Completado';

          this.getMensajesReclamo(this.informacionReclamo.id)
          this.conectarSignalR(this.informacionReclamo.id);
        }
        if (this.informacionReclamo.idEstatus === ReclamoEstatus.Reembolso) {
          this.getDireccionesEntrega(0, '');
        }
        //
        //
        // this.informacionReclamo.idEstatus = 3;
      },
      error: (err) => {
        console.error('Error fetching claim information:', err);
      }
    });
  }

  private conectarSignalR(idReclamo: number): void {
    this.signalRChatService.connectToChat(idReclamo.toString(), '0', (datos: any[]) => {
      console.log(datos)
      this.addMessageToList(datos);
    });
  }

  getTipoUsuarioLabel(tipo: string) {
    switch (tipo) {
      case 'V':
      case 'Vendedor':
        return 'Vendedor (Yo)';
      case 'C':
      case 'Comprador':
        return 'Comprador';
      default:
        return 'Agente Xuba';
    }
  }

  formatearFecha(fecha: string): string {
    return new DatePipe('es-MX').transform(fecha, 'dd MMM yy, HH:mm') ?? '';
  }

  getMensajesReclamo(idReclamo: number) {
    this.subastasService.getMensajesChatReclamo(idReclamo).subscribe({
      next: (msg: any) => {
        this.conversacion = msg;
        console.log(this.conversacion)
      },
      error: (error) => {
        console.log(error)
      }
    })
  }

  inMinimumEstatus(sub: string, minimum: string) {
    let val = this.getClaveSubastatusId(sub);
    let min = this.getClaveSubastatusId(minimum);

    return val >= min;
  }

  getClaveSubastatusId(sub: string) {
    let val = -1;
    switch (sub) {
      case ReclamoSubestatusCve.EsperaGuiaVendedor: val = 1; break;
      case ReclamoSubestatusCve.ReembolsoSinRetorno: val = 2; break;
      case ReclamoSubestatusCve.GuiaRetornoGenerada: val = 3; break;
      case ReclamoSubestatusCve.Enviado: val = 3; break;
      case ReclamoSubestatusCve.Entregado: val = 3; break;
    }


    return val;
  }

  getImageListArray(message: string) {
    return message.split(',');
  }

  addNewMessage() {
    if (this.sendingMessage) return;
    let _data: any = {};
    // if (!this.sendingMessage) {
    if (this.sendingImages) {
      if (this.imagesPreview?.length === 0) {
        return;
      }
      _data = {
        idReclamo: this.informacionReclamo.id,
        imagenes: this.imagesPreview,
        tipoUsuario: 'V',
        idUsuario: 0
      }
      this.saveImageMessageChat(_data);
    } else {
      if (!this.newReclamoMessage || this.newReclamoMessage.trim() == '') {
        return;
      }
      let mensaje = { idReclamo: this.informacionReclamo.id, mensaje: this.newReclamoMessage.trim(), tipoUsuario: 'V', idUsuario: 0 }
      this.saveTextMessageChat(mensaje);
    }



    // this.saveTextMessageChat(mensaje);

    // }

  }

  async timbrarFacturaDeSubastaPremium(idSubasta: number) {
    let r = await this.ss.showConfirmMessage('Si no has agregado tus datos fiscales, se facturara a publico en general.\n<br />¿Deseas proceder con el timbrado de factura?');
    if (r) {
      this.loading = true;
      this.subastasService.timbrarFacturaSubastaPremium(idSubasta).subscribe({
        next: (response) => {
          console.log(response)
          this.loading = false;
          this.subasta!.facturaPremiumTimbrada = true;
          this.ss.showNotification('success', 'Factura timbrada exitosamente');
        },
        error: (err) => {
          console.log(err)
          this.loading = false;
          this.ss.showNotification('error', 'Error al timbrar factura');
        }
      })
    }
    console.log(idSubasta)
  }

  saveTextMessageChat(data: any) {
    this.sendingMessage = true;
    this.subastasService.saveMessageChat(data).subscribe({
      next: (response) => {
        // this.signalRChatService.sendGetMessageAsync(this.informacionReclamo.id);

        // this.addMessageToList(mensaje);
        this.newReclamoMessage = '';
        this.sendingMessage = false;
        this.sendingImages = false;
        this.imagesPreview = [];
        this.newReclamoMessage = '';
      },
      error: (err) => {
        this.sendingMessage = false;
        console.error('Error saving message', err);
      }
    });
  }

  saveImageMessageChat(data: any) {
    this.sendingMessage = true;
    this.subastasService.saveImageMessageChat(data).subscribe({
      next: (response) => {
        // this.signalRChatService.sendGetMessageAsync(this.informacionReclamo.id);

        // this.addMessageToList(mensaje);
        this.newReclamoMessage = '';
        this.sendingMessage = false;
        this.sendingImages = false;
        this.imagesPreview = [];
        this.newReclamoMessage = '';
      },
      error: (err) => {
        this.sendingMessage = false;
        console.error('Error saving message', err);
      }
    });
  }

  addMessageToList(message: any) {
    //let mensaje = { id: this.conversacion.length + 1, fecha: new Date().toISOString(), idUsuario: 1, tipoUsuario: 'C', mensaje: this.newReclamoMessage };
    this.conversacion.push(message);
    this.newReclamoMessage = '';
    setTimeout(() => this.scrollToBottom({ behavior: 'smooth' }), 100);
    this.newMessageClass = 'animate__slideInRight';
    setTimeout(() => {
      this.newMessageClass = '';
    }, 200);
  }


  private scrollToBottom(options?: ScrollToOptions) {
    const el = this.messagesContainer.nativeElement;
    if (!el) return;
    // instantáneo o suave según options
    el.scrollTo({ top: el.scrollHeight, ...(options || {}) });
  }


  showActionButton(estatus: number): boolean {
    return this.currentEstatus.idEstatus === estatus;
  }



  setOpenModal(modalName: string) {
    this.isModalOpen[modalName] = true;
    if (modalName === 'viewer') {
      this.fullScreenImages = this.informacionReclamo.imagenesReclamos;
    }
    if (modalName === 'detalleReclamo') {

      if (this.informacionReclamo.idEstatus === ReclamoEstatus.EnProceso) {
        this.sendingImages = false;
        this.imagesPreview = [];
        setTimeout(() => this.scrollToBottom({ behavior: 'smooth' }), 100);
      }
    }
  }

  openModalViewerChat(url: any) {
    this.fullScreenImages = [{ url: url }];
    // setTimeout(() => {
    console.log(this.fullScreenImages)
    this.isModalOpen['viewer'] = true;
    // this.setOpenModal('viewer');
    // }, 100);

  }

  setCloseModal(modalName: string) {
    this.isModalOpen[modalName] = false;
  }

  onFileChange(event: any) {
    const files = event.target.files;
    // let maxFileCount = this.tipoSubasta === 'general' ? 5 : 100;
    // let maxCantAdd = maxFileCount - this.subasta.imagenes.length;
    // let restFilesCount = files && files.length > maxCantAdd ? maxCantAdd : files.length;
    // if (files && files.length + this.subasta.mimagenesSubasta.length <= maxFileCount) {
    // if (restFilesCount > 0) {
    // for (let i = 0; i < restFilesCount; i++) {
    // for (let i = 0; i < files.length && this.subasta.mimagenesSubasta.length < maxFileCount; i++) {
    const reader = new FileReader();
    reader.onload = (e: any) => {
      // this.subasta.imagenes.push({ base64: e.target.result });
      this.newReclamoMessage = '';
      this.sendingImages = true;
      this.imagesPreview!.push({ base64: e.target.result });
      // this.imagenes.push(e.target.result);
    };
    reader.readAsDataURL(files[0]);
    // }
    // }
    // }
  }

  eliminarImagen(index: number) {
    // this.subasta.imagenes.splice(index, 1);
    this.imagesPreview!.splice(index, 1);
    this.sendingImages = this.imagesPreview!.length > 0;
    // this.imagenes
  }

  changeDireccion() {
    this.listaTiposEnvio = [];
    this.calcularPrecios();
  }

  getCotizarModelFormat() {
    const cotizacion: CotizacionPaqueteriaModel = {
      "codigoPostalOrigen": this.informacionReclamo.direccionEnvio.codigoPostal,
      "ciudadOrigen": this.informacionReclamo.direccionEnvio.municipio,
      "codigoPostalDestino": this.miDireccionEntrega.codigoPostal,
      "ciudadDestino": this.miDireccionEntrega.municipio,
      "peso": this.subasta!.peso,
      "logitud": this.subasta!.largo,
      "ancho": this.subasta!.profundidad,
      "altura": this.subasta!.ancho,
      "fechaEnvio": this.getCotizarFecha()
    }
    return cotizacion;
  }

  getCotizarFecha() {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    return today.toISOString();
  }

  async calcularPrecios() {
    // setTimeout(() => {
    this.precioEnvio = 0;
    let modeloCotizar = this.getCotizarModelFormat();
    console.log(modeloCotizar)
    this.loading = true;
    this.subastasService.cotizarEnvio(modeloCotizar).subscribe({
      next: (data: any) => {
        this.loading = false;
        this.listaTiposEnvio = data.filter((x: any) => x.codigoProducto === 'G' || x.codigoProducto === 'N');
        this.tipoEnvioSeleccionado = this.listaTiposEnvio[0];
        this.precioEnvio = this.tipoEnvioSeleccionado.precio
        this.totalPago = this.precioEnvio;
        // this.totalPago = this.precioEnvio + this.subasta!.apuesta;
        console.log(this.totalPago)
      },
      error: (err) => {
        this.loading = false;
        console.error('Error en la cotización:', err);
      }
    })
    // }, 1500);

  }

  setTimerV2() {
    clearInterval(this.intervalId);
    this.intervalId = setInterval(() => {
      if (this.subasta.remaining > 0) {
        this.subasta.remaining--;
      } else {
        clearInterval(this.intervalId);
        this.getInitialData(this.subasta.id);
      }
    }, 1000);
  }
  onContentClick(event: MouseEvent) {
    event.stopPropagation();
  }
  formatTimeString(total: number): string {
    const dias = Math.floor(total / 86400);
    const horas = Math.floor((total % 86400) / 3600);
    const minutos = Math.floor((total % 3600) / 60);
    const segundos = total % 60;
    return `${dias}d ${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`;
  }
  abrirModalCancelar() {
    this.mostrarModalCancelar = true;
  }

  cerrarModalCancelar() {
    this.mostrarModalCancelar = false;
    this.motivoCancelacion = '';
  }

  confirmarCancelacion() {

    // const usuario = this.authService.currentUser();

    const data = {
      idSubasta: this.subasta.id,
      idUsuario: 0,
      motivo: this.motivoCancelacion
    };

    console.log('Datos enviados:', data);

    this.subastasService.cancelarSubastaVendedor(data).subscribe({
      next: (res: any) => {

        console.log('Respuesta del servidor:', res);

        this.toastr.success('Subasta cancelada correctamente');
        this.subasta.motivoCanclacion = {
          motivoCancelacion: this.motivoCancelacion,
          fechaCancelacion: new Date()
        };

        this.cerrarModalCancelar();

        clearInterval(this.intervalId);

        this.getInitialData(this.subasta.id);

      },
      error: (err) => {
        console.error(err);
        this.toastr.error('No se pudo cancelar la subasta');
      }
    });
  }
  /*getInformacionGanador(idSubasta: number) {
  
    this.subastasService.ConsultarDetalleSeguimientoId(idSubasta).subscribe({
  
      next: (resp: any) => {
  
        this.ganadorInfo = {
          nombre: resp.ganador,
          apuesta: resp.precioFinal,
          imgPerfil: resp.imgPerfilGanador
        };
  
        this.calcularGanancia();
  
      }
  
    });
  
  }*/
  /*getHistorialEstatus(idSubasta:number){
  
    this.subastasService.ConsultarDetalleSeguimientoId(idSubasta).subscribe({
  
      next:(resp:any)=>{
  
        this.subasta.estatus = resp.estatus;
  
        this.listaEstatus = [];
  
      }
  
    });
  
  }*/


  async ofrecerNuevoPrecio() {
    if (!this.nuevaOfertaModel.oferta || this.nuevaOfertaModel.oferta < 1 || this.nuevaOfertaModel.oferta === undefined) {
      this.ss.showNotification('error', 'El valor de la oferta no es valido');
      return;
    }
    if (this.nuevaOfertaModel.oferta > this.subasta!.precio) {
      this.ss.showNotification('error', 'La oferta no puede ser mayor al precio minimo');
      return;
    }
    let r = await this.ss.showConfirmMessage(`¿Desea enviar esta oferta al ganador?`);
    if (r) {
      let dataOferta = {
        idSubasta: this.subasta!.id,
        // idUsuario: this.usuario()!.id,
        oferta: this.nuevaOfertaModel.oferta,
        tipoUsuario: 'VEND'
      }
      this.setCloseModal('nuevaOferta');
      this.loading = true;
      this.subastasService.guardarOFertaCompraSubasta(dataOferta).subscribe({
        next: () => {
          this.loading = false;
          //this.ss.showNotification('success', 'Oferta enviada correctamente');
          // this.CambiarEstatusSubasta(this.subasta!.id, AuctionStatus.PropuestaGanador);
          this.getInitialData(this.subasta!.id);
        },
        error: (err) => {
          this.loading = false;
          let mensaje = err && err.error && err.error.mensaje ? err.error.mensaje : "Error al enviar la oferta";
          this.ss.showNotification('error', mensaje);
          console.log(err)
        }
      });
      // this.CambiarEstatusSubasta(this.subasta!.id, this.oferta2nd? AuctionStatus.PropuestaSiguiente:AuctionStatus.PropuestaGanador);
      this.oferta2nd = false;
    };
  }

  onInput(event: any, atributo: any, fn?: (value: any) => void) {
    const soloNumeros = event.target.value.replace(/[^0-9]/g, '');
    atributo = soloNumeros;
    event.target.value = soloNumeros;
    fn?.(soloNumeros);
  }

  selectTab(tabIndex: number) {
    this.indexTab = tabIndex;
    // this.noDataList = ''
  }

  tiempoStringASegundos(tiempo: string): number {

    if (!tiempo) {
      return 0;
    }

    const partes = tiempo.split(':');

    const horas = Number(partes[0]);
    const minutos = Number(partes[1]);
    const segundos = Number(partes[2]);

    return horas * 3600 + minutos * 60 + segundos;

  }
  onImgError(event: Event) {
    const img = event.target as HTMLImageElement;
    img.src = 'images/nofound5.jpg';
  }
  abrirGaleria(index: number = 0) {
    console.log('Abrir galería', index);

    this.imagenSeleccionada = index;
    this.mostrarGaleria = true;
    this.document.body.style.overflow = 'hidden';

  }

  cerrarGaleria() {
    this.mostrarGaleria = false;
    this.document.body.style.overflow = 'auto';
  }

  seleccionarImagen(index: number) {
    this.imagenSeleccionada = index;
  }



  async getSeguimientoDHL(noGuia: string) {
    console.log('Número de guía:', noGuia);
    // this.listaHistorialDHL = [];
    let resp = await new Promise<any>((resolve, reject) => {
      this.subastasService.GetPaqueteriaSeguimiento(noGuia).subscribe({
        next: (resp: any) => {
          console.log('Respuesta DHL:', resp);
          if (!resp.events || resp.events.length === 0) {
            resolve([])
          }

          // Crear la lista de eventos DHL
          const eventosDHL = resp.events.map((e: any) => {
            let estatus = e.description;
            switch (e.description) {
              case 'Shipment picked up':
                estatus = 'Paquete recolectado';
                break;
              case 'Shipment is out with courier for delivery':
                estatus = 'En ruta para entrega';
                break;
              case 'Delivered':
                estatus = 'Entregado';
                break;
            }
            return {
              estatus,
              descripcion: e.location,
              fecha: e.date,
              tipo: 'DHL'
            };
          }).reverse();
          resolve(eventosDHL);
          // this.listaHistorialDHL = eventosDHL;
          // Buscar "Enviado"
          // const indexEnviado = this.listaHistorial.findIndex(x => x.idEstatus == 13);
          // if (indexEnviado !== -1) {
          // Insertar DHL antes de "Enviado"
          // this.listaHistorial.splice(indexEnviado, 0, ...eventosDHL);
          // }
          // if (indexEnviado !== -1) {
          //   // Quitar el estatus "Enviado"
          //   this.listaHistorial.splice(indexEnviado + eventosDHL.length, 1);
          // }
          // console.log('Historial final:', this.listaHistorial);
        },
        error: (err) => {
          resolve([]);
          console.error('Error DHL:', err);
          // this.listaHistorial = [{
          // estatus: 'No fue posible consultar el seguimiento',
          // descripcion: 'La paquetería no respondió correctamente.',
          // fecha: new Date()
          // }];
        }
      });
    });

    return resp;
  }

  CambiarEstatusSubasta(idSubasta: number, nuevoEstatus: number) {
    this.loading = true;
    this.subastasService.actualizarEstatusSubasta(idSubasta, nuevoEstatus).subscribe({
      next: (resp) => {
        console.log(resp);
        this.loading = false;
        this.getInitialData(idSubasta);
        //this.getHistorialEstatus(idSubasta);
        //this.toastr.success("Estatus actualizado");
      },
      error: (err) => {
        this.loading = false;
        console.error(err);
        this.ss.showNotification('error', 'No se pudo actualizar el estatus', 5000);
        // this.toastr.error("No se pudo actualizar el estatus");
      }
    });
  }

  async aceptarOfertaActual() {

    if (this.listaOfertas.length === 0) {
      this.ss.showNotification('warning', 'No hay ofertas para aceptar.', 5000);
      //this.toastr.warning("No hay ofertas para aceptar.");
      return;
    }

    const ultimaOferta = this.subasta.ultimaContraOferta.oferta; //this.listaOfertas[0].ultimaOferta;

    const r = await this.ss.showConfirmMessage(
      `¿Desea aceptar la oferta de compra actual al precio de ${this.toCurrency(ultimaOferta)}?`
    );

    if (r) {
      //this.loading = true;
      // 1023 es un ejemplo.
      // Aquí debes poner el id del estatus "Pendiente de pago"
      this.CambiarEstatusSubasta(
        this.subasta.id,
        12
      );

    }

  }
  getLastOferta(): number {

    if (!this.listaOfertas || this.listaOfertas.length === 0) {
      return 0;
    }

    return this.listaOfertas[0].ultimaOferta;

  }

  toCurrency(valor: number): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(valor);

  }
  getComisionesUsuario(idUsuario: number) {

    this.subastasService.getComisionesCrearSubasta(idUsuario, 'crearSubasta')
      .subscribe({

        next: (resp: any) => {
          console.log(resp);

          this.listaComisiones = resp;

          this.calcularGanancia();

        },

        error: (err) => {

          console.error(err);

        }

      });

  }
  calcularGanancia() {

    const precioFinal = this.ganadorInfo.apuesta || 0;

    this.comisionXuba = 0;
    this.iva = 0;
    this.isr = 0;

    let totalComision = 0;

    for (const c of this.listaComisiones) {

      switch (c.concepto.toUpperCase()) {

        case 'COMISION DE APP':
          this.comisionXuba =
            c.tipoComision === 'Porcentaje'
              ? (precioFinal * c.porcentaje) / 100
              : c.porcentaje;
          break;

        case 'IVA A CUENTA DE TERCEROS':
          this.iva =
            c.tipoComision === 'Porcentaje'
              ? (precioFinal * c.porcentaje) / 100
              : c.porcentaje;
          break;

        case 'ISR A CUENTA DE TERCEROS':
          this.isr =
            c.tipoComision === 'Porcentaje'
              ? (precioFinal * c.porcentaje) / 100
              : c.porcentaje;
          break;
      }

      totalComision +=
        c.tipoComision === 'Porcentaje'
          ? (precioFinal * c.porcentaje) / 100
          : c.porcentaje;

    }

    this.gananciaTotal = precioFinal - totalComision;

  }
  cargarUltimasVistas() {

    const data = {
      idSubasta: this.subasta.idSubasta,
      pagina: this.paginaVistas,
      registros: this.tamanoPaginaVistas
    };

    this.subastasService.ConsultarUltimasVistas(data).subscribe({
      next: (resp: any) => {

        this.ultimasVistas = resp.data;
        this.totalRegistrosVistas = resp.totalRegistros;

      },
      error: (err) => {
        console.error(err);
      }
    });

  }

  abrirModalVistas() {

    this.paginaVistas = 1;

    this.mostrarModalVistas = true;

    this.cargarUltimasVistas();

  }

  cerrarModalVistas() {

    this.mostrarModalVistas = false;

  } cambiarPaginaVistas(pagina: number) {

    this.paginaVistas = pagina;

    this.cargarUltimasVistas();

  }
  cargarUltimasOfertas() {

    this.subastasService.ConsultarUltimasOfertas(
      this.subasta.id,
      this.paginaOfertas
    ).subscribe({

      next: (resp: any) => {

        console.log(resp);

        this.listaOfertas = resp.ofertas;
        this.totalRegistrosOfertas = resp.totalRegistros;

      },

      error: (err) => {
        console.error(err);
      }

    });

  }
  cambiarPaginaOfertas(pagina: number) {

    if (pagina < 1) {
      return;
    }

    this.paginaOfertas = pagina;

    this.cargarUltimasOfertas();

  }
  abrirModalOfertas() {

    this.paginaOfertas = 1;
    this.mostrarModalOfertas = true;
    this.cargarUltimasOfertas();

  }

  cerrarModalOfertas() {

    this.mostrarModalOfertas = false;

  }
  abrirModalContraoferta() {

    if (this.listaOfertas.length > 0) {
      this.montoContraoferta = this.listaOfertas[0].ultimaOferta;
    }

    this.mostrarModalContraoferta = true;

  }

  cerrarModalContraoferta() {

    this.mostrarModalContraoferta = false;

  }
  confirmarContraoferta() {

    // const usuario = this.authService.currentUser();

    // if (!usuario) {
    //   this.toastr.error('No se encontró el usuario.');
    //   return;
    // }

    const data = {
      idSubasta: this.subasta.id,
      idUsuario: 0,
      oferta: this.montoContraoferta,
      tipoUsuario: 'VEND'
    };

    console.log('Datos enviados de contra oferta:', data);

    this.subastasService.guardarOFertaCompraSubasta(data).subscribe({

      next: (resp: any) => {

        console.log(resp);

        this.toastr.success('Contraoferta enviada correctamente.');

        this.cerrarModalContraoferta();

        // Recargar la información
        this.getInitialData(this.subasta.id);

      },

      error: (err) => {

        console.error(err.error.mensaje);

        this.toastr.error('No se pudo enviar la contraoferta.');

      }

    });

  }
  abrirModalFinalizar() {

    this.mostrarModalFinalizar = true;

  }

  cerrarModalFinalizar() {

    this.mostrarModalFinalizar = false;

  }
  confirmarFinalizarSubasta() {

    //this.CambiarEstatusSubasta(
    this.subasta.id,
      /* id del estatus Finalizada */
      // );

      this.cerrarModalFinalizar();

  }
  get totalPalabras(): number {

    if (!this.motivoCancelacion?.trim()) {
      return 0;
    }

    return this.motivoCancelacion
      .trim()
      .split(/\s+/)
      .filter(p => p.length > 0).length;

  } get totalCaracteres(): number {

    return this.motivoCancelacion
      ? this.motivoCancelacion.trim().length
      : 0;

  }
  volverActivarSubasta() {

    // Aquí irá el consumo de la API

    console.log('Volver a activar la subasta');

  }

  abrirGuiaEnvio() {

    if (!this.subasta.guiaEnvio || this.subasta.guiaEnvio === 'Guía no disponible') {
      this.toastr.warning('La guía de envío aún no está disponible.');
      return;
    }

    if (window.innerWidth <= 767) {

      this.mostrarModalGuiaEnvio = true;
      this.document.body.style.overflow = 'hidden';

      return;
    }

    window.open(this.subasta.guiaEnvio, '_blank');
  }

  cerrarModalGuiaEnvio() {
    this.mostrarModalGuiaEnvio = false;
    this.document.body.style.overflow = 'auto';
  }


  descargarGuia() {
    if (!this.subasta.guiaEnvio || this.subasta.guiaEnvio === 'Guía no disponible') {
      this.toastr.warning('La guía de envío aún no está disponible.');
      return;
    }

    if (!this.subasta?.guiaEnvio) {
      this.toastr.warning('La guía no está disponible.');
      return;
    }
    console.log("Guia: " + this.subasta.guiaEnvio)
    this.subastasService.DescargarGuiaDhl(this.subasta.guiaEnvio);

  }


  descargarComprobante() {
    console.log(this.subasta)
    this.loading = true;
    this.subastasService.descargarComprobantePremium(+this.subasta.id!).subscribe({
      next: (blob: any) => {
        this.loading = false;
        // console.log(response)
        // const url = window.URL.createObjectURL(response);
        // const link = document.createElement('a');

        // link.href = url;
        // link.download = `Recibo_Premium_${this.subasta.id}.pdf`;
        // link.click();

        // window.URL.revokeObjectURL(url);
        const fileName = `Recibo_Premium_${this.subasta.id}.pdf`;
        const w = window as any;

        // Dentro de la app móvil (flutter_inappwebview)
        if (w.flutter_inappwebview?.callHandler) {
          const reader = new FileReader();
          reader.onloadend = () => {
            const base64 = (reader.result as string).split(',')[1];
            w.flutter_inappwebview.callHandler('descargarArchivo', fileName, base64);
          };
          reader.readAsDataURL(blob);
          return;
        }

        // En navegador web: igual que antes
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => {
        this.loading = false;
        this.ss.showNotification('error', 'Error al descargar el comprobante');
        console.log(err)
      }
    })
  }

  descargarFactura(tipo: 'pdf' | 'zip' | 'xml') {
    console.log(this.subasta)

    this.loading = true;
    this.subastasService.descargarFacturaSubasta(+this.subasta.id!, tipo).subscribe({
      next: (blob: any) => {
        this.loading = false;
        console.log(blob)
        const fileName = `Factura_Premium${Date.now()}_${this.subasta.id}.${tipo}`;
        const w = window as any;

        // Dentro de la app móvil (flutter_inappwebview)
        if (w.flutter_inappwebview?.callHandler) {
          const reader = new FileReader();
          reader.onloadend = () => {
            const base64 = (reader.result as string).split(',')[1];
            w.flutter_inappwebview.callHandler('descargarArchivo', fileName, base64);
          };
          reader.readAsDataURL(blob);
          return;
        }

        // En navegador web: igual que antes
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.click();
        window.URL.revokeObjectURL(url);

        // const url = window.URL.createObjectURL(response);
        // const link = document.createElement('a');

        // link.href = url;
        // link.download = `Factura_Premium${Date.now()}_${this.subasta.id}.${tipo}`;
        // link.click();

        // window.URL.revokeObjectURL(url);
      },
      error: (err) => {
        this.loading = false;
        this.ss.showNotification('error', 'Error al descargar el comprobante');
        console.log(err)
      }
    })
  }


  regresar(): void {
    this.router.navigate(['/profile']);
  }

  setLoadingPayment(loading: boolean) {
    this.loading = loading;
    this.textoLoading = this.loading ? 'Procesando pago...' : '';
  }
}
