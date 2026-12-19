import { CommonModule, DatePipe } from '@angular/common';
import { Component, ElementRef, Input, OnInit, Signal, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CotizacionPaqueteriaModel, RecoleccionModel } from '../../../../../models/cotizacion-model';
import { SharedService } from '../../../../../services/shared.service';
import { SubastasService } from '../../../../../services/subastas.service';
import { AuthService } from '../../../../../services/auth.service';
import { AuctionStatus } from '../../../../../../enums/auction-estatus.enum';
import { LoaderComponent } from '../../../../shared-components/loader/loader.component';
import html2pdf from 'html2pdf.js';
import { SafeUrlPipe } from "../../../../../pipes/safeurl";
import { SignalRChatService } from '../../../../../services/signalrchat.service';
import { ActivatedRoute, Router } from '@angular/router';
import { environment } from '../../../../../environment/environment';
import { OpenPayService } from '../../../../../services/openpay.service';
import { GanadorInfo, initDataGanadorInfo } from '../../../../../models/ganador-info-model';
import { FullscreenModalComponent } from '../../../../shared-components/modals/fullscreen-modal/fullscreen-modal.component';
import { ComprobantePago, initDataComprobantePago } from '../../../../../models/comprobante-model';
import { DetalleSubasta, initDataDetalleSubasta } from '../../../../../models/subasta.model';
import { Usuario } from '../../../../../models/usuario-model';
import { ReclamoEstatus } from '../../../../../../enums/reclamo-status.enum';
import { PaymentComponent } from '../../../../shared-components/modals/payment/payment.component';
declare var OpenPay: any;

@Component({
  selector: 'app-winner-view',
  imports: [CommonModule, FormsModule, LoaderComponent, SafeUrlPipe, FullscreenModalComponent, PaymentComponent],
  standalone: true,
  templateUrl: './winner-view.component.html',
  styleUrl: './winner-view.component.css'
})
export class WinnerViewComponent implements OnInit {
  subasta: DetalleSubasta | null = initDataDetalleSubasta();
  // @Input() subasta: Subasta | null = null;
  ganadorInfo: GanadorInfo | null = initDataGanadorInfo();
  @Input() usuario!: Usuario | null;
  @Input() isLoggedIn!: Signal<boolean>;
  @Input() idSubasta!: number;

  ordenEstatusValidaciones: any = {
    SST: 1, ACT: 2, FIN: 3, MNA: 4, PGA: 5,
    RGA: 5, AGA: 5, PSI: 6, ASI: 6, RSI: 6,
    NEF: 10, PDO: 7, PTP: 8, PEV: 0, ENV: 10,
    REC: 11
  };
  showComprobante: boolean = false;
  isModalOpen: any = { etiqueta: false, nuevaOferta: false, disputa: false, detalleReclamo: false, viewer: false };
  tipoEnvioSeleccionado: any;
  listaTiposEnvio: any[] = [];
  cotizarEnvioModel: CotizacionPaqueteriaModel | null = null;
  listaDireccionesEntrega: any[] = [];
  miDireccionEntrega: any;
  nuevaOfertaModel: any = { oferta: null, confirmarOferta: null }
  imagesPreview: string[] = [];
  imagesList: string[] = [];
  categoriaReclamo: any = null;

  // variables temporales ====================== 
  guiaEnvioRetorno: any = null;
  estatusEnvioRetorno: string = 'PEN';
  subestatus = 'GRP';
  paqueteriaRequestModel: any = {
    customerDetails: {}
  }
  recoleccionRequestModel: any = {};
  listaOfertas = [500];
  loading: boolean = false;
  openModal: boolean = false;
  listaSeguimiento: any[] = [];
  listaHistorialEstatusProducto: any[] = [];
  currentEstatus: any = {};
  textoLoading: string = '';
  modeloComprobante: ComprobantePago = initDataComprobantePago();
  // modeloComprobante: any = {
  //   estatus: '',
  //   fecha: '',
  //   idTransaction: '',
  //   metodoPago: '',
  //   cliente: '',
  //   correo: '',
  //   ordenXuba: '',
  //   total: 0,
  //   subtotal: 0,
  //   envio: 0,
  //   nombreArticulo: '',
  //   idArticulo: 0,
  //   descripcion: '',
  //   cantidad: 1,
  //   noAutorizacion: '',
  // }
  infoUsuario: any;
  // infoSubasta: any;
  precioActualSubasta: number = 0;
  precioTotal: number = 0;
  precioComision: number = 0;
  precioEnvio: number = 0;
  openModalDireccion: boolean = false;
  descripcionCargo: string = '';
  metodoPagoDescripcion: string = '';
  animatedClass = '';
  classComprobanteModal = '';
  tarjeta = {
    holder_name: '',
    holder_lastname: '',
    card_number: '',
    expiration_month: '',
    expiration_year: '',
    cvv2: '',
    mail: '',
    phone: '',
  };
  tarjetas: any[] = [];
  selectedCard: any = {};
  listaCategoriasDisputa: any[] = [];
  reclamoModel: any = {
    idSubasta: 0,
    idVendedor: 0,
    idGanador: 0,
    idCategoria: 0,
    idEstatus: 1,
    asunto: '',
    descripcion: '',
    fechaApertura: null,
    imagenesReclamos: []
  }
  informacionReclamo: any = {};
  currentImageIndex = 0;
  conversacion: any[] = [];
  // [{
  //   id:1,fecha: '10/10/2025 12:55',idUsuario:1, tipoUsuario:'C',mensaje:'Hola, recibí el producto pero tiene problemas. La pantalla está rayada y no enciende bien. Adjunto fotos.'},
  //   {id:2,fecha: '10/10/2025 12:55',idUsuario:2, tipoUsuario:'V',mensaje:'Hola, ¿podrías proporcionar más detalles sobre el problema? Gracias.'},
  //   {id:3,fecha: '10/10/2025 12:55',idUsuario:3, tipoUsuario:'A',mensaje:'Hola, estamos revisando tu caso. Te contactaremos pronto con una solución.'},
  //   {id:4,fecha: '10/10/2025 12:55',idUsuario:1, tipoUsuario:'C',mensaje:'Sigo sin recibir informacion'}]
  newReclamoMessage: string = '';
  newMessageClass = '';
  classNavigateImg = '';
  sendingMessage: boolean = false;
  idConexionChat: number = -1;
  terminosRevisados: boolean = false;
  aceptarTerminos: boolean = false;
  url3DS: string | null = null;
  dataParams: any = null;
  isNewCard: boolean = false;
  productoEntregadoDHL = false;
  camposOmitirTarjeta: any = [
    'address', 'allows_charges', 'allows_payouts', 'bank_code', 'bank_name', '', '', '', '',
    '', '', '', '', '', '', ''
  ];
  // USERIDREF
  // en cookies eliminar cualquiere referencia a un id de usuario
  // currentIdUsuario: number = -1;
  //  pasoActual = 
  pasos: any[] = [{ paso: 'Ganada', actual: false }, { paso: 'Pago', actual: false }, { paso: 'Preparacion', actual: true }, { paso: 'Envio', actual: false }, { paso: 'Entrega', actual: false }];
  pasoActual: number = -1;

  get clave(): string {
    // usa aquí la misma fuente que usa esEstatusValido()
    return this.ganadorInfo?.claveEstatus ?? '';
  }
  // get esPrePago(): boolean  { return (GRUPO_ESTATUS.PRE_PAGO  as readonly string[]).includes(this.clave); }
  // get esPostPago(): boolean { return (GRUPO_ESTATUS.POST_PAGO as readonly string[]).includes(this.clave); }
  get imagenPrincipal(): string | null { return this.subasta?.imagenes?.[0]?.url ?? null; }
  get tieneDirecciones(): boolean { return (this.listaDireccionesEntrega?.length ?? 0) > 0; }
  get sinDirecciones(): boolean { return this.listaDireccionesEntrega?.length === 0; }
  get puedeContraofertar(): boolean { return (this.ganadorInfo?.ofertas?.length ?? 0) < 3; }
  get reclamoCerrado(): boolean { return this.informacionReclamo?.cvStatus === 'ENT'; }
  get totalPagarTexto(): string {
    const t = this.toCurrency(this.precioTotal);
    return t !== '$0.00' ? `${t} MXN` : '-- ND --';
  }
  imagesPreviewReclamo: any[] = [];
  sendingImages: boolean = false;
  dataParamsAfter3DSAuth: any = {};
  tipoUsuarioPayment: string = 'comprador';
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;
  @ViewChild('bodyContainer') private bodyContainer!: ElementRef;
  fullScreenImages: any[] = [];
  isFacturaTimbrada: boolean = false;

  constructor(
    private ss: SharedService,
    private subastasService: SubastasService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private openPayService: OpenPayService,
    private signalRChatService: SignalRChatService) {

    this.dataParams = this.route.snapshot.params['permissionData'];
    // this.getInitialGuiaModel();
  }

  // getInitialDataSubastaModel() {
  //   return {
  //     id: -1,
  //     caption: '',
  //     descripcion: '',
  //     ofertaActual: 0,
  //     valorOferta: 0,
  //     largo: 0,
  //     ancho: 0,
  //     profundidad: 0,
  //     peso: 0,
  //     marca: '',
  //     modelo: '',
  //     nuevo: true,
  //     idVendedor: 0,
  //     usuarioVendedor: '',
  //     fotoVendedor: '',
  //     estado: '',
  //     municipio: '',
  //     codigoPostal: '',
  //     tiempoVence: '',
  //     vistas: 0,
  //     ofertas: 0,
  //     imagenes: [],
  //     compraDirecta: false,
  //     precio: 0,
  //     esMiSubasta: false,
  //     urlGuia: '',
  //     cveStatus: ''
  //   }

  // }

  // getInitialGanadorInfoData() {
  //   return {
  //     id: -1,
  //     apuesta: 0,
  //     apellido: '',
  //     cantidadApuestas: 0,
  //     claveEstatus: '',
  //     correo: '',
  //     creado: new Date(),
  //     estatus: '',
  //     idComprador: 0,
  //     idSubasta: 0,
  //     nombre: '',
  //     numGuia: '',
  //     ofertas: [],
  //     telefono: ''
  //   }
  // }

  ngOnInit(): void {
    // this.currentIdUsuario = this.usuario!.id;
    // OpenPay.setId('mz5jjyzabcb3zzpevo0l');
    // OpenPay.setApiKey('pk_f2da5530e74d4c7fbf292d886aba5e50');
    // OpenPay.setSandboxMode(true);
    OpenPay.setId(environment.openPayId);
    OpenPay.setApiKey(environment.openPayApiKey);
    OpenPay.setSandboxMode(environment.openPaySandBox);


    // if(this.ganadorInfo && this.ganadorInfo.numGuia && this.ganadorInfo.numGuia.trim() !== ''){
    // this.GetSegumientoPaqueteria(this.ganadorInfo.numGuia);
    //  this.ganadorInfo.claveEstatus = 'PVE';
    //  this.GetSegumientoPaqueteria('5584773180');
    //  this.GetSegumientoPaqueteria('2035758211');
    // }

    // this.getInitialData();
    // this.getTarjetasUsuario(this.usuario!.id);
    this.getInformacionUsuario(this.usuario!.id);
    // if(this.ganadorInfo && this.ganadorInfo.claveEstatus === 'RCM'){
    //   this.getCategoriasReclamo();
    //   this.getReclamoInfo();
    // }

  }


  private scrollToBottom(options?: ScrollToOptions) {
    const _el = this.messagesContainer.nativeElement;
    const _body = this.bodyContainer.nativeElement;
    if (!_el) return;
    if (!_body) return;
    // instantáneo o suave según options
    _el.scrollTo({ top: _el.scrollHeight, ...(options || {}) });
    _body.scrollTo({ top: _body.scrollHeight, ...(options || {}) })
  }

  getInformacionUsuario(idUsuario: number) {
    // console.log(idUsuario)
    this.authService.consultarDatosUsuario(0).subscribe({
      next: (response: any) => {
        console.log(response)
        this.infoUsuario = response;
        this.getSecureCards();
        // this.getInitialData(true);
        this.getDatosSubasta(this.idSubasta);
      },
      error: (err: any) => {
        console.error('Error fetching user information:', err);
      }
    });
  }

  getCurrentPaso(): number {
    switch (this.currentEstatus.idEstatus) {
      case AuctionStatus.Activa: return -1;
      case AuctionStatus.Finalizada:
      case AuctionStatus.MinimoNoAlcanzado:
      case AuctionStatus.PropuestaGanador:
      case AuctionStatus.PropuestaVendedor:
      case AuctionStatus.RechazoGanador: return 0;
      case AuctionStatus.PendientePago: return 1;
      case AuctionStatus.Pagado:
      case AuctionStatus.PreparacionEnvio: return 2;
      case AuctionStatus.Enviado: return 3;
      case AuctionStatus.Recibido:
      case AuctionStatus.RecepcionCorrecta:
      case AuctionStatus.Reclamo: return 4;
      default: return -1;
    }

  }

  // getInitialData(reloadSubastaInfo?: boolean) {
  //   // if (this.subasta) {

  //   //   console.log(this.subasta)
  //   //   this.precioActualSubasta = this.subasta.apuesta;

  //   //   this.getHistorialEstatus(this.subasta.id, () => {
  //   //     this.getInformacionGanador(this.subasta!.id);
  //   //   });
  //   // }
  //   this.getHistorialEstatus(this.idSubasta)
  //   this.getDatosSubasta(this.idSubasta);
  //   this.getSecureCards();
  // }

  esEstatusValido(lista: string[]) {
    if (!this.ganadorInfo || !this.ganadorInfo.claveEstatus) {
      return;
    }

    return this.isInList(this.ganadorInfo.claveEstatus, lista);
  }

  getSubastaDireccionLabel(): string {
    if (this.subasta && this.subasta.municipio) {
      return `${this.subasta.municipio}, ${this.subasta.estado}`;
    }
    return '';
  }

  setDataParamsAfter3DS() {
    let redirectTo = `subasta-terminada`;
    this.dataParamsAfter3DSAuth = { id: this.subasta!.id, tu: 'comprador', rt: redirectTo, mtap: false, process: 'payment-winner' }
  }

  private conectarSignalR(idReclamo: number): void {
    this.signalRChatService.connectToChat(idReclamo.toString(), '0', (datos: any[]) => {
      // this.signalRChatService.connectToChat(idReclamo.toString(), this.authService.idUsuario, (datos: any[]) => {
      this.addMessageToList(datos);
    });
  }

  getDatosSubasta(id: number) {
    this.loading = true;
    // this.subastasService.getAuctionById(id).subscribe({
    this.subastasService.ConsultarSubastaOfertarId(id).subscribe({
      next: (subasta) => {
        console.log(subasta)
        this.subasta = subasta;
        let precioEnvio = this.ss.getLocalStorageEncodedKey('tmp_shippment_price') ?? 0;
        if (precioEnvio != 0) {
          this.precioEnvio = +precioEnvio;
        }
        this.setDataParamsAfter3DS();
        // this.precioActualSubasta = this.subasta.apuesta;
        // this.precioTotal = 10;
        this.loading = false;
        this.listaHistorialEstatusProducto = subasta.historialEstatus;
        this.listaHistorialEstatusProducto = this.listaHistorialEstatusProducto.filter(x => x.descripcion != null && x.descripcion.trim() != '');
        this.currentEstatus = this.listaHistorialEstatusProducto[0] ?? { estatus: 'N/D', descripcion: '--' }
        this.pasoActual = this.getCurrentPaso();
        this.getDireccionesEntrega();
        this.getInformacionGanador(this.idSubasta);
        // this.getHistorialEstatus(this.idSubasta);

      },
      error: (err) => {
        console.error('Error fetching auction details:', err);
        this.loading = false;
      }
    })
  }

  async tryTimbrarFactura() {
    let r = await this.ss.showConfirmMessage('Si no has agregado tus datos fiscales, se facturara a publico en general.\n<br />¿Deseas proceder con el timbrado de factura?');
    if (!r) return;
    this.loading = true;
    setTimeout(() => {
      this.loading = false;
      this.isFacturaTimbrada = !this.isFacturaTimbrada;
      this.ss.showNotification('success', 'Factura timbrada exitosamente.');
    }, 1500);
  }

  abrirGuiaEnvioRetorno() {

    if (!this.informacionReclamo!.guiaDevolucion || this.informacionReclamo!.guiaDevolucion === 'Guía no disponible') {
      this.ss.showNotification('warning', 'La guía de envío aún no está disponible.');
      return;
    }

    if (window.innerWidth <= 767) {

      // this.mostrarModalGuiaEnvio = true;
      // this.document.body.style.overflow = 'hidden';

      return;
    }

    window.open(this.informacionReclamo!.guiaDevolucion, '_blank');
  }

  getSubdescripcionPorEstatus(idEstatus: number) {
    let desc = '';
    switch (idEstatus) {
      case AuctionStatus.PorAprobar: desc = 'Envíado'; break;
      case 2: desc = 'Recibido'; break;
      case 3: desc = 'Cancelado'; break;
      case 4: desc = 'Rechazado'; break;
      case 5: desc = 'Pendiente'; break;
      case 6: desc = 'En Revisión'; break;
      case 7: desc = 'Pagado'; break;
      case 8: desc = 'Reembolsado'; break;
      case 9: desc = 'Cancelado'; break;
      case 10: desc = 'Rechazado'; break;
      case 11: desc = 'Pendiente'; break;
      case 12: desc = 'En Revisión'; break;
      case 13: desc = 'Pagado'; break;
      case 14: desc = 'Reembolsado'; break;
    }
    return desc;
  }


  getInformacionGanador(IdSubasta: number) {
    console.log(IdSubasta)
    this.loading = true;
    this.subastasService.GetInformacionSubastaTerminada(IdSubasta).subscribe({
      next: (response: GanadorInfo) => {
        this.ganadorInfo = response;
        console.log(this.ganadorInfo)

        this.precioActualSubasta = this.ganadorInfo.apuesta;
        this.loading = false;
        this.subasta!.cveStatus = this.ganadorInfo.claveEstatus;



        this.checkAndLoadDataByStatus();
        //
      },
      error: (err) => {
        this.loading = false;
        this.ss.showNotification('error', 'Error al obtener informacion del ganador');
        console.error('Error fetching winner information:', err);
      }
    });
  }

  checkAndLoadDataByStatus() {
    //   if(this.ganadorInfo.numGuia && this.ganadorInfo.numGuia.trim() !== ''){
    //     // this.GetSegumientoPaqueteria(this.ganadorInfo.numGuia);
    //     this.GetSegumientoPaqueteria(this.ganadorInfo.numGuia);
    // }
    if (this.ganadorInfo) {
      switch (this.ganadorInfo.claveEstatus) {
        case 'REC': this.productoEntregadoDHL = true;
          break;
        //   case 'PDO':
        //   case 'PEV':
        //   case 'RCC':
        case 'RCM': this.getReclamoInfo();
          break;

        //     if (this.ganadorInfo.numGuia) {
        //       this.GetSegumientoPaqueteria(this.ganadorInfo.numGuia);
        //     }

        //     if (this.subasta?.mestatus.cveStatus === 'RCM') {
        //       this.getReclamoInfo();
        //     }

        //     break;
      }
    }

  }

  async getSecureCards() {
    // this.openPayService.getTarjetasUsuario(this.infoUsuario.id).subscribe({
    this.openPayService.GetTarjetasUsuario(0).subscribe({
      next: (response: any) => {
        console.log(response)
        this.tarjetas = response;
        let newCard = this.getNewCardModel();
        this.tarjetas.push(newCard);
        // this.loading = false;
      },
      error: (err) => {
        console.log(err)
        // this.loading = false;
        //this.ss.showNotification('error', 'Hubo un problema al intentar obtener la lista de tarjetas');

      }
    })
  }



  getDireccionesEntrega() {
    // console.log(idUsuario)
    this.subastasService.GetDireccionesUsuario(0, '').subscribe({
      next: (response: any) => {
        console.log(response)
        this.listaDireccionesEntrega = response;
        this.miDireccionEntrega = this.listaDireccionesEntrega.length > 0 ? this.listaDireccionesEntrega.find((direccion: any) => direccion.predeterminada) : null;

        if (!this.miDireccionEntrega && this.listaDireccionesEntrega.length > 0) {
          this.miDireccionEntrega = this.listaDireccionesEntrega[0];
        }
        // if(this.miDireccionEntrega && this.miDireccionEntrega !== null && this.miDireccionEntrega !== undefined){
        this.calcularPrecios();
        // }
      },
      error: (error: any) => {
      }
    }
    );
  }

  getNewCardModel() {
    return {
      id: null,
      holder_name: '',
      holder_lastname: '',
      card_number: '',
      expiration_month: '',
      expiration_year: '',
      cvv2: '',
      mail: '',
      phone: '',
    };
  }

  // toCurrency(valor: any){
  //  return this.ss.toCurrency(valor); 
  // }

  addNewMessage() {
    if (this.sendingMessage) return;
    let _data: any = {};
    // if (!this.sendingMessage) {
    if (this.sendingImages) {
      if (this.imagesPreviewReclamo?.length === 0) {
        return;
      }
      _data = {
        idReclamo: this.informacionReclamo.id,
        imagenes: this.imagesPreviewReclamo,
        tipoUsuario: 'C',
        idUsuario: 0
      }
      this.saveImageMessageChat(_data);
    } else {
      if (!this.newReclamoMessage || this.newReclamoMessage.trim() == '') {
        return;
      }
      let mensaje = { idReclamo: this.informacionReclamo.id, mensaje: this.newReclamoMessage.trim(), tipoUsuario: 'C', idUsuario: 0 }
      this.saveTextMessageChat(mensaje);
    }

    // if (!this.sendingMessage) {
    //   if (!this.newReclamoMessage || this.newReclamoMessage.trim() == '') {
    //     return;
    //   }
    //   this.sendingMessage = true;

    //   let mensaje = { idReclamo: this.informacionReclamo.id, mensaje: this.newReclamoMessage.trim(), tipoUsuario: 'C', idUsuario: 0 }
    //   this.subastasService.saveMessageChat(mensaje).subscribe({
    //     next: (response) => {
    //       this.newReclamoMessage = '';
    //       this.sendingMessage = false;
    //     },
    //     error: (err) => {
    //       this.sendingMessage = false;
    //       console.error('Error saving message', err);
    //     }
    //   });
    // }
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

  saveTextMessageChat(data: any) {
    this.sendingMessage = true;
    this.subastasService.saveMessageChat(data).subscribe({
      next: (response) => {
        // this.signalRChatService.sendGetMessageAsync(this.informacionReclamo.id);

        // this.addMessageToList(mensaje);
        this.newReclamoMessage = '';
        this.sendingMessage = false;
        this.sendingImages = false;
        this.imagesPreviewReclamo = [];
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
        this.imagesPreviewReclamo = [];
      },
      error: (err) => {
        this.sendingMessage = false;
        console.error('Error saving message', err);
      }
    });
  }


  getCategoriasReclamo() {
    this.subastasService.getCategoriasReclamo().subscribe({
      next: (categorias: any) => {

        this.listaCategoriasDisputa = categorias;
      },
      error: (err) => {
        console.error('Error fetching dispute categories:', err);
      }
    });
  }

  getImageListArray(message: string) {
    return message.split(',');
  }

  saveReclamo() {
    this.reclamoModel.fechaApertura = new Date();
    this.reclamoModel.idSubasta = this.subasta!.id;
    this.reclamoModel.idVendedor = this.subasta!.idVendedor;
    this.reclamoModel.idGanador = this.ganadorInfo!.idComprador;
    let r = this.getClearBase64(this.imagesList);
    for (let image of r) {
      this.reclamoModel.imagenesReclamos.push({ url: image });
    }
    this.setCloseModal('disputa');
    this.loading = true;
    this.subastasService.addReclamo(this.reclamoModel).subscribe({
      next: (response) => {
        this.loading = false;
        this.ss.showNotification('success', 'Reclamo creado exitosamente');
        this.getDatosSubasta(this.idSubasta)
        // this.getInitialData(true);
      },
      error: (err) => {
        this.loading = false;
        console.error('Error saving reclamo', err);
      }
    });
  }

  acceptTerms() {
    this.terminosRevisados = true;
  }

  navigateImage(to: string, event: any) {
    event.stopPropagation();
    switch (to) {
      case 'prev':
        if (this.currentImageIndex > 0) {
          this.classNavigateImg = 'animate__fadeOutRight';
          setTimeout(() => {
            this.currentImageIndex--;
            this.classNavigateImg = 'animate__fadeInLeft';
          }, 350);
        }
        break;
      case 'next':
        if (this.currentImageIndex < this.informacionReclamo.imagenesReclamos.length - 1) {
          this.classNavigateImg = 'animate__fadeOutLeft';
          setTimeout(() => {
            this.currentImageIndex++;
            this.classNavigateImg = 'animate__fadeInRight';
          }, 350);
          // this.currentImageIndex++;
        }
        break;
    }
  }

  getClearBase64(array: any[]) {
    let _array = [];
    for (let i of array) {
      // let url = i;
      let index = i.indexOf('base64');
      let firstPart = i.substring(0, index + 7);

      let b64 = i.replace(firstPart, '');
      _array.push(b64);
    }
    return _array;
  }

  nextEstatusReclamo() {
    if (this.informacionReclamo.idEstatus === 3) {
      if (this.subestatus === 'GRP') {
        this.subestatus = 'GRL';
      }
      else if (this.subestatus === 'GRL') {
        this.subestatus = 'PER';
      }
      else if (this.subestatus === 'PER') {
        this.subestatus = 'PRP';
      }
      else {
        this.informacionReclamo.idEstatus++;
      }
    } else {
      this.informacionReclamo.idEstatus++;
    }
  }

  async downloadPdf() {
    // try {
    //   const timestamp = Date.now();
    //   const filename = `guide_label-return-${this.subasta!.id}-${timestamp}.pdf`;
    //   const resp = await fetch(this.subasta!.urlGuia, { credentials: 'same-origin' }); // o mode:'cors' según sea necesario
    //   if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    //   const blob = await resp.blob();
    //   const blobUrl = URL.createObjectURL(blob);
    //   const a = document.createElement('a');
    //   a.href = blobUrl;
    //   a.download = filename;
    //   document.body.appendChild(a);
    //   a.click();
    //   a.remove();
    //   URL.revokeObjectURL(blobUrl);
    // } catch (err) {
    //   console.error('Error descargando PDF:', err);
    //   alert('No se pudo descargar el PDF (CORS o URL inaccesible).');
    // }
  }




  getReclamoInfo() {
    this.subastasService.getInfoDetalleReclamo(this.subasta!.id).subscribe({
      next: (reclamoInfo: any) => {
        this.informacionReclamo = reclamoInfo;
        console.log('reclamo')
        console.log(this.informacionReclamo)
        this.getMensajesReclamo(reclamoInfo.id)
        this.conectarSignalR(this.informacionReclamo.id);
        // this.informacionReclamo.idEstatus = 3;
      },
      error: (err) => {
        console.error('Error fetching claim information:', err);
      }
    });
  }

  getMensajesReclamo(idReclamo: number) {
    this.subastasService.getMensajesChatReclamo(idReclamo).subscribe({
      next: (msg: any) => {
        console.log(msg)
        this.conversacion = msg;
      },
      error: (error) => {
        console.log(error)
      }
    })
  }

  setToProcesoTemporal() {
    this.informacionReclamo.idEstatus = 2;
  }

  getTipoUsuarioLabel(tipo: string) {
    switch (tipo) {
      case 'V':
      case 'Vendedor':
        return 'Vendedor';
      case 'C':
      case 'Comprador':
        return 'Comprador (Yo)';
      default:
        return 'Agente Xuba';
    }
  }

  formatearFecha(fecha: string): string {
    return new DatePipe('es-MX').transform(fecha, 'dd MMM yy, HH:mm') ?? '';
  }



  onFileChange(event: any) {
    const files = event.target.files;
    let maxFileCount = 5;
    if (files && files.length <= maxFileCount) {
      for (let i = 0; i < files.length && this.imagesList.length < maxFileCount; i++) {
        const reader = new FileReader();
        reader.onload = (e: any) => {
          this.imagesList.push(e.target.result);
          this.imagesPreview!.push(e.target.result);
          // this.imagenes.push(e.target.result);
        };
        reader.readAsDataURL(files[i]);
      }
    }
  }

  onFileChangeReclamo(event: any) {
    const files = event.target.files;
    const reader = new FileReader();
    reader.onload = (e: any) => {
      this.newReclamoMessage = '';
      this.sendingImages = true;
      this.imagesPreviewReclamo!.push({ base64: e.target.result });
    };
    reader.readAsDataURL(files[0]);
  }

  eliminarImagenReclamo(index: number) {
    // this.subasta.imagenes.splice(index, 1);
    this.imagesPreviewReclamo!.splice(index, 1);
    this.sendingImages = this.imagesPreviewReclamo!.length > 0;
    // this.imagenes
  }

  getInitialGuiaModel() {
    this.paqueteriaRequestModel = this.ss.getInitialGuiaModel();
  }

  isInMinimumStatus(clave: string, minCve: string) {
    let current = this.ordenEstatusValidaciones[clave];
    let minimo = this.ordenEstatusValidaciones[minCve];
    return current >= minimo;
  }

  isInMinimumStatusTo(clave: string, minCve: string, to: string) {
    let current = this.ordenEstatusValidaciones[clave];
    let minimo = this.ordenEstatusValidaciones[minCve];
    let toStatus = this.ordenEstatusValidaciones[to];
    return current >= minimo && current < toStatus;
  }

  getCotizarModelFormat() {
    const cotizacion: CotizacionPaqueteriaModel = {
      "codigoPostalOrigen": this.subasta!.codigoPostal,
      "ciudadOrigen": this.subasta!.municipio,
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

  setLoadingPayment(loading: boolean) {
    this.loading = loading;
    this.textoLoading = this.loading ? 'Procesando pago...' : '';
  }

  getCorrectDateFormat(): string {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    let fecha = '';
    const yyyy = tomorrow.getUTCFullYear();
    const mm = String(tomorrow.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(tomorrow.getUTCDate()).padStart(2, '0');
    const hh = String(tomorrow.getUTCHours()).padStart(2, '0');
    const mi = String(tomorrow.getUTCMinutes()).padStart(2, '0');
    const ss = String(tomorrow.getUTCSeconds()).padStart(2, '0');
    fecha = `${yyyy}-${mm}-${dd}T${hh}:${mi}:${ss} GMT+00:00`;
    return fecha;
  }

  getCotizarFecha() {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    return today.toISOString();
  }

  getPrecioActualSubasta() {

  }


  async calcularPrecios() {
    //this.precioActualSubasta =  this.ganadorInfo.apuesta;
    // this.precioActualSubasta = this.ganadorInfo.ofertas && this.ganadorInfo.ofertas.length > 0 ? this.ganadorInfo.ofertas[this.ganadorInfo.ofertas.length - 1].oferta : this.ganadorInfo.apuesta;
    // this.precioComision = 12.00;
    this.precioEnvio = 0;
    // this.precioTotal = this.subasta.apuesta + this.precioComision + this.precioEnvio;
    let modeloCotizar = this.getCotizarModelFormat();
    this.loading = true;
    console.log(modeloCotizar)
    this.subastasService.cotizarEnvio(modeloCotizar).subscribe({
      next: (data: any) => {
        this.loading = false;
        this.listaTiposEnvio = data.filter((x: any) => x.codigoProducto === 'G' || x.codigoProducto === 'N');
        // this.listaTiposEnvio[0].precio += 100;
        this.tipoEnvioSeleccionado = this.listaTiposEnvio[0];
        this.precioEnvio = this.tipoEnvioSeleccionado.precio
        // this.precioTotal = 1;
        this.precioTotal = +(this.precioActualSubasta + this.precioEnvio).toFixed(2);
      },
      error: (err) => {
        this.loading = false;

        console.error('Error en la cotización:', err);
      }

    })
    // this.precioTotal = 
    // let re = await new Promise<any>((resolve, reject) => {
    //   this.subastasService.getSeguidores(2).subscribe({
    //     next: (data) => resolve(data),
    //     error: (err) => reject(err)
    //   })
    // });

    // this.precioTotal = this.precio + this.precioComision;
  }

  changeTipoEnvio() {
    this.precioEnvio = this.tipoEnvioSeleccionado?.precio || 0;
    this.precioTotal = +(this.precioActualSubasta + this.precioEnvio).toFixed(2);
    // this.precioTotal = this.subasta!.apuesta  + this.precioEnvio;
  }

  contraOfertar() {
    this.isModalOpen.nuevaOferta = true;
  }


  async ofrecerNuevoPrecio() {
    if (!this.nuevaOfertaModel.oferta || this.nuevaOfertaModel.oferta < 1 || this.nuevaOfertaModel.oferta === undefined) {
      this.ss.showNotification('error', 'El valor de la oferta no es valido');
      return;
    }

    let r = await this.ss.showConfirmMessage(`¿Desea enviar esta contraoferta al vendedor?`);
    if (r) {
      let dataOferta = {
        idSubasta: this.subasta!.id,
        idUsuario: this.usuario!.id,
        oferta: this.nuevaOfertaModel.oferta,
        tipoUsuario: 'COMP'
      }
      this.setCloseModal('nuevaOferta');
      this.loading = true;
      this.subastasService.guardarOFertaCompraSubasta(dataOferta).subscribe({
        next: () => {
          this.loading = false;
          this.getDatosSubasta(this.idSubasta);
          //this.ss.showNotification('success', 'Oferta enviada correctamente');
          // this.CambiarEstatusSubasta(this.subasta!.id, AuctionStatus.PropuestaVendedor);

        },
        error: (err) => {
          this.loading = false;
          let mensaje = err && err.error && err.error.mensaje ? err.error.mensaje : "Error al enviar la oferta";
          this.ss.showNotification('error', mensaje);
          console.log(err)
        }
      });
      // this.CambiarEstatusSubasta(this.subasta!.id, this.oferta2nd? AuctionStatus.PropuestaSiguiente:AuctionStatus.PropuestaGanador);
      // this.oferta2nd = false;
    };
  }

  changeDireccion() {
    this.calcularPrecios();
  }

  getPrecioEnvio(): number {
    return this.precioEnvio;
  }


  toCurrency(valor: number): string {
    return this.ss.toCurrency(valor);
  }

  setComprobanteModel() {
    let clienteNombre = `${this.ganadorInfo?.nombre} ${this.ganadorInfo?.apellido}`

    this.modeloComprobante = {
      estatus: '',
      fecha: '',
      idTransaction: '',
      metodoPago: '',
      cliente: clienteNombre,
      correo: '',
      ordenXuba: `AX-${this.subasta!.id}-${this.ganadorInfo!.idComprador}`,
      total: this.precioTotal,
      subtotal: this.ganadorInfo!.apuesta,
      envio: this.precioEnvio,
      nombreArticulo: `Item#${this.subasta!.id}-${this.subasta!.caption}`,
      idArticulo: this.subasta!.id,
      descripcion: this.descripcionCargo,
      cantidad: 1,
      noAutorizacion: '',
    };
  }

  isInList(current: string, lista: string[]) {
    // console.log(current)
    return lista.includes(current);
  }

  getLastOferta() {
    return this.ganadorInfo!.ofertas && this.ganadorInfo!.ofertas.length > 0 ? this.ganadorInfo!.ofertas[this.ganadorInfo!.ofertas.length - 1].oferta : 0;
  }

  GetSegumientoPaqueteria(noGuia: string) {
    this.subastasService.GetPaqueteriaSeguimiento(noGuia).subscribe((seguimiento: any) => {
      this.listaSeguimiento = seguimiento.events;
      const eventosDHL = seguimiento.events.map((e: any) => {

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
          desStatus: estatus,
          labelC: e.location,
          fecha: e.date,
          tipo: 'DHL'
        };

      }).reverse();
      // Elimina los eventos DHL anteriores
      //this.listaHistorialEstatusProducto =
      //this.listaHistorialEstatusProducto.filter(x => x.tipo !== 'DHL');

      // Buscar el último PEV
      const indexPEV = this.listaHistorialEstatusProducto.findIndex(
        (x: any) => x.cveStatus === 'RCC' || x.cveStatus === 'PEV'
      );

      // if (this.subasta?.mestatus.cveStatus === 'RCC') {

      //   this.listaHistorialEstatusProducto.splice(
      //     indexPEV + 1,
      //     0,
      //     ...eventosDHL
      //   );

      // }
      // if (this.subasta?.mestatus.cveStatus === 'PEV') {

      //   this.listaHistorialEstatusProducto.unshift(...eventosDHL);

      // }

      this.productoEntregadoDHL = seguimiento.events.some((e: any) => e.description === 'Delivered');

    });
  }

  // getHistorialEstatus(IdSubasta: number) {
  //   this.subastasService.GetHistorialEstatusSubasta(IdSubasta).subscribe({
  //     next: (historial: any) => {
  //       this.listaHistorialEstatusProducto = historial;
  //     },
  //     error: (error: any) => {
  //       console.error('Error fetching history information:', error);
  //     }
  //   });
  // }



  toDateFormat(fechaISO: string) {
    const fecha = new Date(fechaISO);

    const dia = String(fecha.getDate()).padStart(2, '0');
    const mes = String(fecha.getMonth() + 1).padStart(2, '0'); // Mes empieza en 0
    const anio = fecha.getFullYear();

    const hora = String(fecha.getHours()).padStart(2, '0');
    const minuto = String(fecha.getMinutes()).padStart(2, '0');

    return `${dia}/${mes}/${anio} ${hora}:${minuto}`;
  }

  createPaqueteriaModel() {


    this.paqueteriaRequestModel = this.ss.getPaqueteriaGuiaModel(this.subasta!, this.miDireccionEntrega, this.infoUsuario);

    //Cambiar la api de guardar direccion, para que se registre un telefono y correo en cada direccion

    // this.paqueteriaRequestModel = this.ss.getPaqueteriaGuiaModel(this.subasta!, this.subasta!.direccion, this.subasta!.direccion, this.miDireccionEntrega, this.infoUsuario);

    // this.paqueteriaRequestModel.idsubasta = this.subasta!.id;
    // this.paqueteriaRequestModel.plannedShippingDateAndTime = this.getCorrectDateFormat()//"2025-08-23T19:19:40 GMT+00:00"
    // this.paqueteriaRequestModel.content = {
    //   "packages": [
    //       {
    //         "typeCode": "2BP",
    //         "weight": this.subasta!.peso,
    //         "dimensions": {
    //           "length": this.subasta!.largo,
    //           "width": this.subasta!.profundidad,
    //           "height": this.subasta!.ancho
    //         }
    //       }
    //     ],
    //     "isCustomsDeclarable": false,
    //     "description": "Producto: " + this.subasta!.caption,
    //     "incoterm": "DAP",
    //     "unitOfMeasurement": "metric"
    // }
    // //ENVIA
    // this.paqueteriaRequestModel.customerDetails.shipperDetails = {
    //   "postalAddress": {
    //         "postalCode": this.subasta!.direccion.codigoPostal,
    //         "cityName": this.subasta!.direccion.municipio,
    //         "countryCode": "MX",
    //         "addressLine1": `${this.subasta!.direccion.calle} ${this.subasta!.direccion.numeroExt} ${this.subasta!.direccion.numeroInt}`,
    //         "addressLine2": this.subasta!.direccion.colonia,
    //         "countryName": "Mexico"
    //   },
    //   "contactInformation": {
    //     "email": this.subasta!.direccion.correo,
    //     "phone": this.subasta!.direccion.telefono,
    //     "mobilePhone": "2563456227231",
    //     "companyName": "XUBA",
    //     "fullName": `${this.subasta!.musuarios.nombre} ${this.subasta!.musuarios.apellido}`
    //   },
    //   "registrationNumbers": [
    //     {
    //       "typeCode": "VAT",
    //       "number": "244444911",
    //       "issuerCountryCode": "MX"
    //     }
    //   ],
    //   "typeCode": "business"
    // }
    // //RECIBE
    // this.paqueteriaRequestModel.customerDetails.receiverDetails = {
    //   "postalAddress": {
    //     "postalCode": this.miDireccionEntrega.codigoPostal,
    //     "cityName": this.miDireccionEntrega.municipio,
    //     "countryCode": "MX",
    //     "addressLine1": `${this.miDireccionEntrega.calle} ${this.miDireccionEntrega.numeroExt} ${this.miDireccionEntrega.numeroInt}`,
    //     "addressLine2": this.miDireccionEntrega.colonia,
    //     "countryName": "Mexico"
    //   },
    //   "contactInformation": {
    //     "email": this.infoUsuario.correo,
    //     "phone": this.infoUsuario.telefono,
    //     "mobilePhone": this.infoUsuario.telefono,
    //     "companyName": "XUBA",
    //     "fullName": `${this.infoUsuario.nombre} ${this.infoUsuario.apellido}`
    //   },
    //   "registrationNumbers": [
    //     {
    //       "typeCode": "VAT",
    //       "number": "12345678",
    //       "issuerCountryCode": "MX"
    //     }
    //   ],
    //   "typeCode": "business"
    // }
  }

  createRecoleccionModel() {
    // this.recoleccionRequestModel = {
    //   idSubasta: this.subasta!.id,
    //   nombre: `${this.subasta!.musuarios.nombre} ${this.subasta!.musuarios.apellido}`,
    //   telefono: this.subasta!.musuarios.telefono,
    //   correo: this.subasta!.direccion.correo,
    //   codigoPostal: this.subasta!.direccion.codigoPostal,
    //   ciudad: this.subasta!.direccion.municipio,
    //   direccion1: `${this.subasta!.direccion.calle} ${this.subasta!.direccion.numeroExt}`,
    //   direccion2: `${this.subasta!.direccion.colonia} ${this.subasta!.direccion.numeroInt ?? ''}`,
    //   numeroGuia: '', // Se llena después de generar la guía
    //   peso: this.subasta!.peso,
    //   largo: this.subasta!.largo,
    //   ancho: this.subasta!.profundidad,
    //   alto: this.subasta!.ancho,
    //   horarecolecta: this.subasta?.horaRecolecta
    // };
  }


  async procesarPago() {
    let omitir = this.ss.isValidValue(this.selectedCard.id) ? ['card_number'] : ['id']
    const _card = {
      card_number: this.tarjeta.card_number,
      cvv2: this.tarjeta.cvv2,
      expiration_month: this.tarjeta.expiration_month,
      expiration_year: this.tarjeta.expiration_year,
      holder_lastname: this.tarjeta.holder_lastname,
      holder_name: this.tarjeta.holder_name,
      id: this.selectedCard.id,
      mail: this.tarjeta.mail,
      phone: this.tarjeta.phone
    }
    console.log(_card)
    if (!this.ss.isValidModel(_card, omitir)) {
      this.ss.showNotification('error', 'Datos faltantes');
      return;
    } else {
      if (+_card.expiration_month > 12) {
        this.ss.showNotification('error', 'El mes de expiración de la tarjeta no es válido.', 3000);
        return;
      }
      let r = await this.ss.showConfirmMessage('¿Desea proceder con el pago?');
      if (r) {

        if (_card.id) {
          this.setComprobanteModel();
          let d_id = this.ss.getDeviceSessionID();
          console.log(d_id)
          let metodoPagoDescripcion = `Tarjeta • ${this.selectedCard.brand} • **** ${this.selectedCard.card_number}`;
          this.modeloComprobante.metodoPago = metodoPagoDescripcion;
          this.textoLoading = 'Procesando pago...'
          this.GenerarCargo('', d_id, _card.id)

        } else {
          this.tokenizarTarjeta(_card);
        }
      }
    }
  }

  async tokenizarTarjeta(card: any) {
    this.loading = true;
    this.textoLoading = 'Procesando pago...'
    this.setComprobanteModel();
    let r = await this.ss.tokenizarTarjeta(card);
    console.log(r)
    // let r = await this.ss.tokenizarTarjeta(this.tarjeta);
    if (r.ok) {
      this.modeloComprobante.metodoPago = r.metodo_desc;
      this.GenerarCargo(r.token_id, r.deviceSessionId);
    } else {
      this.loading = false;
      this.ss.showNotification('error', r.msg, 6000)
    }
  }

  generarModeloCargo(deviceSessionId: any, encodedAuth: string) {
    let userData = this.authService.getUserData();
    console.log(userData)
    const dataCharge: any = {
      // 'token': tokenId,
      // 'amount': this.subasta!.apuesta,
      'amount': this.precioTotal,
      'description': 'Pago subasta GANADA-' + userData.id + '-' + this.subasta!.caption,
      'name': this.tarjeta.holder_name,
      'lastName': this.tarjeta.holder_lastname,
      'email': this.tarjeta.mail,
      'phone': this.tarjeta.phone,
      'use_3d_secure': true,
      'device_session_id': deviceSessionId,
      'redirect_url': `${environment.threeds_redirect_url}/${encodedAuth}`
      // 'redirect_url': `http://localhost:4200/payment-callback/${encodedAuth}` 
      // 'redirect_url': 'https://www.xuba.mx/subasta-terminada/eyJpZFN1YmFzdGEiOjU1MzUsInRpcG9Vc3VhcmlvIjoiY29tcHJhZG9yIn0%3D' 
      // window.open(res.payment_method.url, '_blank');
      // 
    };
    return dataCharge;
  }

  async getChargePaymentResponse(dataChargeModel: any, card_id?: any) {
    let responseCharge = await new Promise<any>((res, rej) => {
      if (card_id) {
        this.openPayService.GenerarCargoSecureCard(dataChargeModel).subscribe({
          next: (response: any) => {
            this.loading = false;
            res({ success: true, result: response });
          },
          error: (error: any) => {
            this.loading = false;
            res({ success: false, result: error });
          }
        });
      } else {
        this.openPayService.GenerarCargo(dataChargeModel).subscribe({
          next: (response: any) => {
            this.loading = false;
            res({ success: true, result: response });
          },
          error: (error: any) => {
            this.loading = false;
            res({ success: false, result: error });
          }
        });
      }
    });
    return responseCharge;
  }

  setResponseComprobanteData(response: any) {
    this.modeloComprobante.noAutorizacion = response.authorization;
    this.modeloComprobante.idTransaction = response.id;
    this.modeloComprobante.fecha = response.operation_date;
    this.modeloComprobante.estatus = 'Completado';
    this.modeloComprobante.correo = this.tarjeta.mail;
  }

  setToXubaComprobante(response: any) {
    this.ss.setLocalStorageEncodedKey('transaction_id', response.id);
    this.ss.setLocalStorageEncodedKey('tmp_direccion_eg', this.miDireccionEntrega.id);
    this.ss.setLocalStorageEncodedKey('tmp_ticket_model', JSON.stringify(this.modeloComprobante));
    this.ss.setLocalStorageEncodedKey('tmp_paqueteria_model', JSON.stringify(this.paqueteriaRequestModel));
    this.ss.setLocalStorageEncodedKey('tmp_recoleccion_model', JSON.stringify(this.recoleccionRequestModel)
    );
  }

  async GenerarCargo(tokenId: string, deviceSessionId: any, card_id?: any) {
    // let userData = this.authService.getUserData();
    let _redirectTo = `subasta-terminada`
    // let _redirectTo = `subasta-terminada/${this.dataParams}`
    // let dataParamsEndAuth = JSON.stringify({ redirectTo: _redirectTo, moveToAuthPage:false});
    let dataParamsEndAuth = JSON.stringify({ id: this.subasta!.id, tu: 'comprador', rt: _redirectTo, mtap: false, process: 'payment-winner' });
    // let dataParamsEndAuth = JSON.stringify({idSubasta: this.subasta!.id, tipoUsuario:'comprador', autoRedirect: false, redirectTo: _redirectTo, moveToAuthPage:false, process:'payment-winner'});
    let encodedAuth = this.ss.encodeToBase64(dataParamsEndAuth);
    this.ss.setLocalStorageEncodedKey('tmp_shippment_price', JSON.stringify(this.precioEnvio));

    const dataCharge: any = this.generarModeloCargo(deviceSessionId, encodedAuth!);
    console.log(dataCharge)
    console.log(JSON.stringify(dataCharge))
    if (card_id) {
      dataCharge.idTarjeta = card_id;
      dataCharge.customerId = this.infoUsuario.customer_Id
      dataCharge.deviceSessionId = deviceSessionId
      dataCharge.redirectUrl = dataCharge.redirect_url
    } else {
      dataCharge.token = tokenId;
    }
    this.loading = true;
    let responseCharge = await this.getChargePaymentResponse(dataCharge, card_id);
    console.log(responseCharge)
    if (responseCharge.success) {
      let res: any = card_id ? responseCharge.result : JSON.parse(responseCharge.result.message);
      if (res.error_code || res.error_message) {
        let textoError = this.ss.getMensajeTextoErrorOpenPay(res.error_code ?? res.error_message);
        this.ss.showNotification('error', textoError, 6000);
      } else {
        this.afterProcessCharge(res);
      }

    } else {
      let mensaje = responseCharge.result.error.message ? responseCharge.result.error.message : 'Hubo un problema al generar el cargo'
      let textoError = responseCharge.result.error && responseCharge.result.error.detail ? this.parseOpenpayError(responseCharge.result.error.detail) : null;
      let _mensaje = textoError ? textoError.description : mensaje;
      this.ss.showNotification('error', _mensaje, 5000);
      return;
    }
  }

  afterProcessCharge(response: any) {
    this.setResponseComprobanteData(response);
    if (response.status === 'completed') {
      this.CambiarEstatusSubasta(this.subasta!.id, AuctionStatus.PreparacionEnvio, true);
    } else {
      this.createPaqueteriaModel();
      this.createRecoleccionModel();
      //ahconsole.log(JSON.stringify(this.paqueteriaRequestModel));
      this.setToXubaComprobante(response)
      this.moveTo3DAuth(response);
    }
  }

  moveTo3DAuth(response: any) {
    setTimeout(() => {
      let dataParams = JSON.stringify({ 'id': this.subasta!.id, 'tid': response.id, tu: 'comprador', 'rt': response.payment_method.url, mtap: true });
      let encoded = this.ss.encodeToBase64(dataParams);
      this.router.navigate(['/payment-callback', encoded]);
    }, 100);
  }

  parseOpenpayError(msg: string): any | null {
    const start = msg.indexOf('{');
    const end = msg.lastIndexOf('}');
    if (start === -1 || end <= start) return null;

    try {
      return JSON.parse(msg.substring(start, end + 1));
    } catch {
      return null;
    }
  }


  //12 = Pendiente pago = 
  CambiarEstatusSubasta(idSubasta: number, nuevoEstatus: number, generaGuia?: boolean) {

    if (!this.loading) this.loading = true;
    this.subastasService.actualizarEstatusSubasta(idSubasta, nuevoEstatus).subscribe({
      next: (response) => {
        // this.loading = false;
        this.loading = false;
        this.ss.showNotification('success', 'Informacion actualizada correctamente');

        // this.closeModal();
        // this.getInitialData(this.subasta.id);
        // if (generaGuia) {
        //   this.generarGuiaDeEnvio();
        // } else {
        //   // this.getInitialData(true);
        // }
        this.getDatosSubasta(this.idSubasta);
        // 
      },
      error: (error) => {
        this.ss.showNotification('error', 'Hubo un problema al cambiar estatus');
        this.loading = false;
        setTimeout(() => { this.openComprobante(); }, 350);
        console.error('Error al actualizar estatus:', error);
      }
    });
  }

  generarGuiaDeEnvio() {
    this.textoLoading = 'Generando guia...'
    this.loading = true;
    this.createPaqueteriaModel();
    this.createRecoleccionModel();
    //this.probarGuia();


    setTimeout(() => {
      this.subastasService.generarGuiaPaqueteria(this.paqueteriaRequestModel).subscribe({
        next: (response: any) => {
          this.recoleccionRequestModel.numeroGuia = response.shipmentTrackingNumber;
          console.log("respuesta de guia")
          console.log(response)
          console.log(this.recoleccionRequestModel)

          // if (!this.subasta?.entregaSucursal) {
          //   console.log('Antes de generar recolección');


          //   this.subastasService.generarRecoleccion(this.recoleccionRequestModel)

          //     .subscribe({
          //       next: (resp: any) => {
          //         console.log(resp)
          //       },
          //       error: (err: any) => {
          //         console.error('Error al crear la recolección', err);
          //       }
          //     });

          // }

          this.loading = false;
          this.closeModal();
          // this.getInitialData(true);

          // if (!this.subasta?.entregaSucursal) {
          //   this.ss.showNotification(
          //     'success',
          //     'Pago procesado correctamente. DHL recogerá el paquete en el domicilio del vendedor.'
          //   );
          // } else {
          //   this.ss.showNotification(
          //     'success',
          //     'Pago procesado correctamente. La guía de envío fue generada con éxito.'
          //   );
          // }
          setTimeout(() => { this.openComprobante(); }, 350);
        },
        error: (error) => {
          this.loading = false;
          this.ss.showNotification('error', 'Hubo un problema al generar la guia de envio');
          this.showComprobante = true;
          this.openComprobante();
          setTimeout(() => { this.openComprobante(); }, 350);
          console.error('Error al generar la guía de envío:', error.error);
        }
      });
    }, 200);

  }

  probarGuia() {
    this.paqueteriaRequestModel = {
      idsubasta: 1045,

      plannedShippingDateAndTime: "2026-07-25T10:00:00GMT-06:00",

      pickup: {
        isRequested: false
      },

      productCode: "N",

      getRateEstimates: true,

      accounts: [
        {
          number: "987283375",
          typeCode: "shipper"
        }
      ],

      valueAddedServices: [],

      outputImageProperties: {
        printerDPI: 300,
        encodingFormat: "pdf",
        imageOptions: [
          {
            typeCode: "waybillDoc",
            templateName: "EPL2_200",
            isRequested: true,
            hideAccountNumber: false,
            numberOfCopies: 1
          }
        ],
        splitTransportAndWaybillDocLabels: false,
        allDocumentsInOneImage: true,
        splitDocumentsByPages: false,
        splitInvoiceAndReceipt: false,
        receiptAndLabelsInOneImage: false
      },

      customerDetails: {
        shipperDetails: {
          postalAddress: {
            postalCode: "32310",
            cityName: "Ciudad Juárez",
            countryCode: "MX",
            addressLine1: "Av. Ejercito Nacional 6454",
            addressLine2: "Partido Iglesias",
            countryName: "Mexico"
          },

          contactInformation: {
            email: "remitente.juarez@example.com",
            phone: "+526566001122",
            companyName: "xuba",
            fullName: "Juan Pérez"
          },

          registrationNumbers: [
            {
              typeCode: "VAT",
              number: "XAXX010101000",
              issuerCountryCode: "MX"
            }
          ],

          typeCode: "business"
        },

        receiverDetails: {
          postalAddress: {
            postalCode: "32310",
            cityName: "Ciudad Juárez",
            countryCode: "MX",
            addressLine1: "Paseo Triunfo de la República 3976",
            addressLine2: "Partido Escobedo",
            countryName: "Mexico"
          },

          contactInformation: {
            email: "recepcion.juarez@example.com",
            phone: "+526566299900",
            companyName: "Hotel Lucerna Juárez",
            fullName: "María Gómez"
          },

          registrationNumbers: [],

          typeCode: "business"
        }
      },

      content: {
        packages: [
          {
            typeCode: "2BP",
            weight: 2.5,
            dimensions: {
              length: 30,
              width: 20,
              height: 15
            }
          }
        ],
        isCustomsDeclarable: false,
        description: "Refacciones y documentos impresos",
        incoterm: "DDP",
        unitOfMeasurement: "metric"
      },

      getTransliteratedResponse: false,

      estimatedDeliveryDate: {
        isRequested: true,
        typeCode: "QDDF"
      },

      getAdditionalInformation: []
    };
  }

  async marcarProductoRecibido() {
    let r = await this.ss.showConfirmMessage(`¿Desea marcar este producto como recibido?`);
    if (r) {
      this.CambiarEstatusSubasta(this.subasta!.id, AuctionStatus.Recibido);
    }
  }

  closeComprobante() {
    this.classComprobanteModal = 'animate__zoomOut';
    setTimeout(() => {
      this.showComprobante = false;
    }, 250);
  }

  openComprobante() {
    this.classComprobanteModal = 'animate__zoomIn';
    this.showComprobante = true;
  }

  onContentClick(event: MouseEvent) {
    event.stopPropagation();
  }

  closeModal() {
    if (this.loading) return;
    this.openModal = false;
  }

  openModalPago() {
    this.isModalOpen.pago = true;
  }


  onInput(event: any, atributo: any, fn?: (value: any) => void) {
    const soloNumeros = event.target.value.replace(/[^0-9]/g, '');
    atributo = soloNumeros;
    event.target.value = soloNumeros;
    fn?.(soloNumeros);
    // Actualiza el input si el usuario pegó algo no numérico
  }

  // async getTarjetasUsuario(idUsuario: number) {
  //   this.tarjetas = await this.ss.loadLocalData('Cq@3K$K$RD') ?? [];
  //   if (this.tarjetas.length > 0) {
  //     this.tarjetas = this.tarjetas.filter(x => x.id_user === idUsuario);
  //   }

  // }

  changeTarjetaSeleccionada() {
    Object.assign(this.tarjeta, this.selectedCard);
  }

  setOpenModal(modalName: string) {

    switch (modalName) {
      case 'detalleReclamo':
        if (this.informacionReclamo.idEstatus === ReclamoEstatus.EnProceso) {
          this.sendingImages = false;
          this.imagesPreviewReclamo = [];
          setTimeout(() => this.scrollToBottom({ behavior: 'smooth' }), 100);
        }
        break;
      case 'disputa':
        this.getCategoriasReclamo();
        break;
      case 'viewer':
        this.fullScreenImages = this.informacionReclamo.imagenesReclamos;
        break;

    }
    this.isModalOpen[modalName] = true;
    // if(modalName === 'detalleReclamo'){
    //   if(this.informacionReclamo.idEstatus === 2){
    //     setTimeout(() => this.scrollToBottom({ behavior: 'smooth' }), 100);
    //   }
    // }

  }
  setCloseModal(modalName: string) {
    this.isModalOpen[modalName] = false;
  }

  onCloseModal(modalName: string) {
    this.isModalOpen[modalName] = false;
  }

  //  setOpenModal(modalName: string) {
  //   this.isModalOpen[modalName] = true;
  //   if (modalName === 'viewer') {
  //     this.fullScreenImages = this.informacionReclamo.imagenesReclamos;
  //   }
  //   if (modalName === 'detalleReclamo') {

  //     if (this.informacionReclamo.idEstatus === ReclamoEstatus.EnProceso) {
  //       this.sendingImages = false;
  //       this.imagesPreview = [];
  //       setTimeout(() => this.scrollToBottom({ behavior: 'smooth' }), 100);
  //     }
  //   }
  // }
  descargarGuia(urlGuia: string) {
    if (!urlGuia || urlGuia === 'Guía no disponible') {
      this.ss.showNotification('warning', 'La guía de envío aún no está disponible.');
      return;
    }

    if (!urlGuia) {
      this.ss.showNotification('warning', 'La guía no está disponible.');
      return;
    }

    this.subastasService.DescargarGuiaDhl(urlGuia);

  }


  openModalViewerChat(url: any) {
    this.fullScreenImages = [{ url: url }];
    // setTimeout(() => {
    console.log(this.fullScreenImages)
    this.isModalOpen['viewer'] = true;
    // this.setOpenModal('viewer');
    // }, 100);

  }

  async AceptarOfertaGanador() {
    let r = await this.ss.showConfirmMessage(`¿Desea aceptar la oferta de compra actual al precio de: ${this.toCurrency(this.getLastOferta())}?`);
    if (r) {
      this.CambiarEstatusSubasta(this.subasta!.id, AuctionStatus.PendientePago);
    }
  }

  async ConfirmarCorrectaRecepcion() {
    let r = await this.ss.showConfirmMessage(`¿Desea confirmar que recibio correctamente el articulo recibido?`);
    if (r) {
      this.CambiarEstatusSubasta(this.subasta!.id, AuctionStatus.RecepcionCorrecta);
    }
  }

  async rechazarOfertaGanador() {
    let r = await this.ss.showConfirmMessage(`¿Desea rechazar la oferta? \n Una vez aceptado, se concluira la subasta`);
    if (r) {
      this.CambiarEstatusSubasta(this.subasta!.id, AuctionStatus.RechazoGanador);
    }
  }

  abrirNuevaDisputa() {

  }

  // async print(){
  //   setTimeout(() => {
  //    this.ss.ImprimirTicket();
  //  }, 250);
  // try {
  //   await this.ss.captureAndPrintInline('printContainer', {
  //     scale: 2,                 // aumenta resolución (2-3 recomendado)
  //     backgroundColor: '#ffffff', // fuerza fondo blanco si tu comprobante tiene color de fondo
  //     fileName: undefined       // o 'comprobante_tr_ABC123.png' si quieres descargar
  //   });
  // } catch (err: any) {
  //   this.ss.showNotification('error','Error al intentar imprimir\n' + err.toString())
  //   console.error('Error al capturar/imprimir:', err);
  // }
  // window.print();
  // }


  async downloadComprobante() {
    const timestamp = Date.now();
    const _filename = `xuba_pay-${this.subasta!.id}-${timestamp}.pdf`;
    const element: any = document.getElementById('printContainer');
    const opt: any = {
      margin: 10,
      filename: _filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    html2pdf().set(opt).from(element).save();
    // this.ss.showNotification('success','Operation completed successfully');
    // this.ss.showNotification('error','Operation completed successfully');
    // this.ss.showNotification('info','Operation completed successfully');
    // this.ss.showNotification('warning','Operation completed successfully');
    // this.ss.showConfirmMessage('asdasdasdasd');
  }
}
