#include "ValleyWalker.h"
#include "ValleyProps.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Components/CapsuleComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Components/InputComponent.h"
#include "Components/LightComponent.h"
#include "Components/SkyLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/DirectionalLight.h"
#include "Engine/Engine.h"
#include "Engine/ExponentialHeightFog.h"
#include "Engine/PointLight.h"
#include "Engine/SkyLight.h"
#include "Engine/StaticMeshActor.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/GameUserSettings.h"
#include "GameFramework/PlayerController.h"
#include "InputCoreTypes.h"
#include "HAL/FileManager.h"
#include "HAL/PlatformMisc.h"
#include "Misc/Parse.h"
#include "Misc/CommandLine.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "NiagaraComponent.h"
#include "NiagaraFunctionLibrary.h"
#include "NiagaraSystem.h"
#include "UnrealClient.h"

AValleyWalker::AValleyWalker()
{
    PrimaryActorTick.bCanEverTick=true;
    GetCapsuleComponent()->InitCapsuleSize(32.f,88.f);
    BaseEyeHeight=74.f;
    bUseControllerRotationYaw=true;
    UCharacterMovementComponent* M=GetCharacterMovement();
    M->MaxWalkSpeed=256;
    M->MaxAcceleration=970;
    M->BrakingDecelerationWalking=1260;
    M->MaxStepHeight=41;
    M->SetWalkableFloorAngle(48);
}

void AValleyWalker::SetupPlayerInputComponent(UInputComponent* I)
{
    Super::SetupPlayerInputComponent(I);
    I->BindAxis(TEXT("North"),this,&AValleyWalker::Forward);
    I->BindAxis(TEXT("East"),this,&AValleyWalker::Right);
    I->BindAxis(TEXT("LookX"),this,&AValleyWalker::LookX);
    I->BindAxis(TEXT("LookY"),this,&AValleyWalker::LookY);
    I->BindAxis(TEXT("Zoom"),this,&AValleyWalker::Wheel);
    I->BindAxis(TEXT("Lift"),this,&AValleyWalker::Lift);
    I->BindKey(EKeys::LeftShift,IE_Pressed,this,&AValleyWalker::Run);
    I->BindKey(EKeys::LeftShift,IE_Released,this,&AValleyWalker::Walk);
    I->BindKey(EKeys::F,IE_Pressed,this,&AValleyWalker::Rest);
    I->BindKey(EKeys::P,IE_Pressed,this,&AValleyWalker::Photograph);
    I->BindKey(EKeys::Enter,IE_Pressed,this,&AValleyWalker::TakePhoto);
    I->BindKey(EKeys::T,IE_Pressed,this,&AValleyWalker::NextHour);
    I->BindKey(EKeys::Y,IE_Pressed,this,&AValleyWalker::ToggleClock);
    I->BindKey(EKeys::B,IE_Pressed,this,&AValleyWalker::NextWeather);
    I->BindKey(EKeys::One,IE_Pressed,this,&AValleyWalker::Low);
    I->BindKey(EKeys::Two,IE_Pressed,this,&AValleyWalker::Medium);
    I->BindKey(EKeys::Three,IE_Pressed,this,&AValleyWalker::High);
    I->BindKey(EKeys::F1,IE_Pressed,this,&AValleyWalker::View1);
    I->BindKey(EKeys::F2,IE_Pressed,this,&AValleyWalker::View2);
    I->BindKey(EKeys::F3,IE_Pressed,this,&AValleyWalker::View3);
    I->BindKey(EKeys::F4,IE_Pressed,this,&AValleyWalker::View4);
    I->BindKey(EKeys::F5,IE_Pressed,this,&AValleyWalker::View5);
    I->BindKey(EKeys::F6,IE_Pressed,this,&AValleyWalker::View6);
}

void AValleyWalker::BeginPlay()
{
    Super::BeginPlay();
    SafeLocation=GetActorLocation();
    UWorld* W=GetWorld();
    for (TActorIterator<ADirectionalLight> It(W);It;++It) Sun=It->GetLightComponent();
    for (TActorIterator<ASkyLight> It(W);It;++It) Sky=It->GetLightComponent();
    for (TActorIterator<AExponentialHeightFog> It(W);It;++It) Fog=It->GetComponent();
    for (TActorIterator<APointLight> It(W);It;++It) Lanterns.Add(It->GetLightComponent());
    for (TActorIterator<AStaticMeshActor> It(W);It;++It)
    {
        if (It->ActorHasTag(TEXT("Evening"))) Windows.Add(It->GetStaticMeshComponent());
        if (It->ActorHasTag(TEXT("Rain"))) RainField=It->GetStaticMeshComponent();
        if (It->ActorHasTag(TEXT("Snow"))) SnowField=It->GetStaticMeshComponent();
    }
    Cameras.SetNum(10);
    for (TActorIterator<ACameraActor> It(W);It;++It)
        for (int32 I=0;I<Cameras.Num();++I)
            if (It->ActorHasTag(FName(*FString::Printf(TEXT("Lens%02d"),I)))) Cameras[I]=*It;
    if (Petals)
    {
        for (TActorIterator<AValleyCluster> It(W);It;++It)
            if (It->ActorHasTag(TEXT("PetalFallback"))) It->SetActorHiddenInGame(true);
        UNiagaraFunctionLibrary::SpawnSystemAttached(Petals,GetRootComponent(),NAME_None,FVector(0,0,420),
            FRotator::ZeroRotator,EAttachLocation::KeepRelativeOffset,true);
    }
    int32 Quality=1;
    if (FParse::Value(FCommandLine::Get(),TEXT("ValleyQuality="),Quality))
        SetQuality(FMath::Clamp(Quality,0,2));
    if (FParse::Param(FCommandLine::Get(),TEXT("ValleySurvey"))) StartSurvey();
    Illuminate();
}

void AValleyWalker::Forward(float V)
{
    if (bPhoto) PhotoIntent.X=V;
    else if (!Seat.IsValid()) AddMovementInput(FRotator(0,GetControlRotation().Yaw,0).Vector(),V);
}
void AValleyWalker::Right(float V)
{
    if (bPhoto) PhotoIntent.Y=V;
    else if (!Seat.IsValid()) AddMovementInput(FRotator(0,GetControlRotation().Yaw+90,0).Vector(),V);
}
void AValleyWalker::Lift(float V) { if (bPhoto) PhotoIntent.Z=V; }
void AValleyWalker::Wheel(float V) { if (bPhoto) Lens=FMath::Clamp(Lens-3.f*V,24.f,105.f); }
void AValleyWalker::LookX(float V) { AddControllerYawInput(V*.46f*Lens/84.f); }
void AValleyWalker::LookY(float V) { AddControllerPitchInput(V*.46f*Lens/84.f); }
void AValleyWalker::Run() { bFast=true; GetCharacterMovement()->MaxWalkSpeed=538; }
void AValleyWalker::Walk() { bFast=false; GetCharacterMovement()->MaxWalkSpeed=256; }

void AValleyWalker::Rest()
{
    if (!Controller || bPhoto) return;
    if (Seat.IsValid()) { Seat.Reset(); Controller->SetControlRotation(SavedLook); return; }
    double Best=282.;
    for (TActorIterator<AValleySeat> It(GetWorld());It;++It)
    {
        const double D=FVector::Dist(GetActorLocation(),It->GetActorLocation());
        if (D<Best) { Best=D; Seat=*It; }
    }
    if (Seat.IsValid())
    {
        GetCharacterMovement()->StopMovementImmediately();
        SavedLook=GetControlRotation();
        Controller->SetControlRotation(Seat->GetActorRotation());
    }
}

void AValleyWalker::Photograph()
{
    if (!Controller || SurveyIndex>=0) return;
    if (Seat.IsValid()) Rest();
    if (!bPhoto)
    {
        SavedLook=GetControlRotation();
        SavedLens=Lens;
        GetCharacterMovement()->StopMovementImmediately();
        PhotoLocation=GetPawnViewLocation();
    }
    else { Controller->SetControlRotation(SavedLook); Lens=SavedLens; }
    PhotoIntent=FVector::ZeroVector;
    bPhoto=!bPhoto;
}
void AValleyWalker::TakePhoto()
{
    if (SurveyIndex<0) FScreenshotRequest::RequestScreenshot(false);
}
void AValleyWalker::CalcCamera(float Dt, FMinimalViewInfo& Out)
{
    Super::CalcCamera(Dt,Out);
    Out.Location=bPhoto?PhotoLocation:(Seat.IsValid()?Seat->GetActorLocation():GetPawnViewLocation());
    Out.Rotation=GetControlRotation();
    Out.FOV=Lens;
    Out.bConstrainAspectRatio=false;
}
void AValleyWalker::UseCamera(int32 Index)
{
    if (!Controller || !Cameras.IsValidIndex(Index) || !Cameras[Index].IsValid()) return;
    if (!bPhoto) Photograph();
    const ACameraActor* Cam=Cameras[Index].Get();
    PhotoLocation=Cam->GetActorLocation();
    Controller->SetControlRotation(Cam->GetActorRotation());
    Lens=Cam->GetCameraComponent()->FieldOfView;
}
void AValleyWalker::View1(){ UseCamera(1); }
void AValleyWalker::View2(){ UseCamera(2); }
void AValleyWalker::View3(){ UseCamera(3); }
void AValleyWalker::View4(){ UseCamera(5); }
void AValleyWalker::View5(){ UseCamera(7); }
void AValleyWalker::View6(){ UseCamera(9); }

void AValleyWalker::Tick(float Dt)
{
    Super::Tick(Dt);
    if (!bArrived && Controller && Cameras.IsValidIndex(0) && Cameras[0].IsValid())
    {
        Controller->SetControlRotation(Cameras[0]->GetActorRotation());
        Lens=Cameras[0]->GetCameraComponent()->FieldOfView;
        bArrived=true;
    }
    if (SurveyIndex>=0) SurveyFrame();
    else if (bPhoto)
    {
        const FRotator R=GetControlRotation();
        const FVector Delta=R.Vector()*PhotoIntent.X+FRotator(0,R.Yaw+90,0).Vector()*PhotoIntent.Y+FVector::UpVector*PhotoIntent.Z;
        PhotoLocation+=Delta.GetClampedToMaxSize(1.)*(bFast?1120.:410.)*Dt;
        const double K=FMath::Max(1.,PhotoLocation.Size2D()/8800.);
        PhotoLocation.X/=K; PhotoLocation.Y/=K;
        PhotoLocation.Z=FMath::Clamp(PhotoLocation.Z,32.,5800.);
    }
    const FVector P=GetActorLocation();
    const FVector Focus=bPhoto?PhotoLocation:GetPawnViewLocation();
    // Only move the active field. A metre grid avoids linking the rain to
    // every millimetre of head motion.
    if (RainField.IsValid() && Weather==2 && !Rain) RainField->SetWorldLocation(Focus.GridSnap(100.));
    if (SnowField.IsValid() && Weather==3 && !Snow) SnowField->SetWorldLocation(Focus.GridSnap(100.));
    if (FMath::Square(P.X/8100.)+FMath::Square(P.Y/7900.)>=1. || P.Z<88.)
    {
        GetCharacterMovement()->StopMovementImmediately();
        SetActorLocation(SafeLocation,false,nullptr,ETeleportType::TeleportPhysics);
    }
    else if (GetCharacterMovement()->IsMovingOnGround() && P.Z>93.) SafeLocation=P;
    if (bCycle && !bPhoto) Hours=FMath::Fmod(Hours+Dt/90.f,24.f);
    LightDelay-=Dt;
    if (LightDelay<=0.f && (bCycle || LightDelay<-1.f))
    {
        Illuminate();
        LightDelay=.2f;
    }
}

void AValleyWalker::NextHour()
{
    Hours=Hours<6.65f?6.7f:Hours<11.9f?12.f:Hours<17.3f?17.5f:Hours<20.9f?21.f:6.7f;
    Illuminate();
}
void AValleyWalker::ToggleClock() { bCycle=!bCycle; }
void AValleyWalker::NextWeather()
{
    Weather=(Weather+1)%5;
    if (Precipitation.IsValid()) Precipitation->Deactivate();
    UNiagaraSystem* System=Weather==2?Rain.Get():(Weather==3?Snow.Get():nullptr);
    if (RainField.IsValid()) RainField->SetVisibility(Weather==2 && !System);
    if (SnowField.IsValid()) SnowField->SetVisibility(Weather==3 && !System);
    if (System)
        Precipitation=UNiagaraFunctionLibrary::SpawnSystemAttached(System,GetRootComponent(),NAME_None,
            FVector(0,0,780),FRotator::ZeroRotator,EAttachLocation::KeepRelativeOffset,true);
    Illuminate();
}
void AValleyWalker::Illuminate()
{
    const float S=FMath::Sin((Hours-6.f)*PI/12.f);
    const float Day=FMath::SmoothStep(-.146f,.155f,S);
    const float Gold=1.f-FMath::SmoothStep(.07f,.51f,FMath::Abs(S-.066f));
    const float SunPower=Weather==0?1.f:(Weather==4?.54f:.29f);
    const FLinearColor Sunny=FMath::Lerp(FLinearColor(1.f,.925f,.775f),FLinearColor(1.f,.426f,.159f),Gold);
    if (Sun.IsValid())
    {
        Sun->GetOwner()->SetActorRotation(FRotator(-FMath::Max(4.f,FMath::Abs(S)*57.f),-74.f+(Hours-9.5f)*14.f,0));
        Sun->SetLightColor(FMath::Lerp(FLinearColor(.264f,.431f,.965f),Sunny,Day));
        Sun->SetIntensity(FMath::Lerp(.38f,3.7f+6.4f*FMath::Max(0.f,S),Day)*SunPower);
    }
    if (Sky.IsValid()) Sky->SetIntensity(.33f+Day*(Weather==0?1.12f:1.51f));
    if (Fog.IsValid())
    {
        const float Haze=Weather==4?.129f:Weather==0?.0115f:.041f;
        Fog->SetFogDensity(Haze+.023f*Gold);
        Fog->SetFogHeightFalloff(.283f);
        Fog->SetFogInscatteringColor(FMath::Lerp(FLinearColor(.027f,.069f,.174f),FMath::Lerp(
            FLinearColor(.424f,.672f,.89f),FLinearColor(.95f,.545f,.354f),Gold),Day));
    }
    const float Evening=1.f-Day+.22f*Gold;
    for (auto& L:Lanterns) if (L.IsValid()) L->SetIntensity(Evening*1480.f);
    for (auto& M:Windows) if (M.IsValid())
    {
        M->SetScalarParameterValueOnMaterials(TEXT("Evening"),Evening);
        M->SetScalarParameterValueOnMaterials(TEXT("Overcast"),Weather==0?0.f:.73f);
    }
}
void AValleyWalker::SetQuality(int32 Tier)
{
    if (!GEngine) return;
    if (UGameUserSettings* Settings=GEngine->GetGameUserSettings())
    {
        Settings->SetOverallScalabilityLevel(Tier);
        Settings->SetResolutionScaleValueEx(Tier==0?67.f:(Tier==1?83.f:100.f));
        Settings->ApplyNonResolutionSettings();
    }
}
void AValleyWalker::Low(){ SetQuality(0); }
void AValleyWalker::Medium(){ SetQuality(1); }
void AValleyWalker::High(){ SetQuality(2); }

// Standalone only. Each pose is held through warm-up and sampling. A row is
// recorded only after the engine has written the matching viewport PNG.
void AValleyWalker::StartSurvey()
{
    for (const auto& Cam:Cameras) if (!Cam.IsValid())
    {
        UE_LOG(LogTemp,Error,TEXT("ValleySurvey missing camera. Recheck the authored map."));
        FPlatformMisc::RequestExit(false);
        return;
    }
    SurveyDir=FPaths::ConvertRelativePathToFull(FPaths::ProjectSavedDir()/TEXT("Surveys")/FDateTime::UtcNow().ToString(TEXT("%Y%m%d-%H%M%S")));
    IFileManager::Get().MakeDirectory(*SurveyDir,true);
    if (!FFileHelper::SaveStringToFile(TEXT("image,hour,width,height,frames,fps,p95_ms,quality\n"),
        *(SurveyDir/TEXT("frames.csv")),FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM))
    {
        UE_LOG(LogTemp,Error,TEXT("Survey directory is not writable: %s"),*SurveyDir);
        FPlatformMisc::RequestExit(false);
        return;
    }
    SurveyIndex=0; bCycle=false;
}
void AValleyWalker::SurveyFrame()
{
    if (!Controller) return;
    const double Now=FPlatformTime::Seconds();
    if (SurveyStart==0)
    {
        bPhoto=true;
        const int32 View=SurveyIndex<10?SurveyIndex:(SurveyIndex==10?2:SurveyIndex==11?3:SurveyIndex==12?5:4);
        Hours=SurveyIndex<10?9.5f:(SurveyIndex==10?6.7f:SurveyIndex==11?12.f:SurveyIndex==12?17.5f:21.f);
        UseCamera(View); Illuminate();
        SurveyStart=LastSample=Now;
        Samples.Reset();
        bAwaitingCapture=false;
        return;
    }
    const double Age=Now-SurveyStart;
    if (!bAwaitingCapture)
    {
        if (Age>(SurveyIndex==0?14.:5.)) Samples.Add((Now-LastSample)*1000.);
        LastSample=Now;
        if (Age<(SurveyIndex==0?20.:11.) || Samples.Num()<3) return;
        PendingShot=SurveyDir/FString::Printf(TEXT("%02d.png"),SurveyIndex);
        FScreenshotRequest::RequestScreenshot(PendingShot,false,false);
        bAwaitingCapture=true;
        return;
    }
    if (FScreenshotRequest::IsScreenshotRequested() || IFileManager::Get().FileSize(*PendingShot)<=0)
    {
        if (Age>60.)
        {
            UE_LOG(LogTemp,Error,TEXT("Capture did not finish: %s"),*PendingShot);
            SurveyIndex=-1;
            FPlatformMisc::RequestExit(false);
        }
        return;
    }
    double Total=0;
    for (double Sample:Samples) Total+=Sample;
    Samples.Sort();
    int32 Width=0,Height=0;
    if (APlayerController* PC=Cast<APlayerController>(Controller)) PC->GetViewportSize(Width,Height);
    const int32 Tier=GEngine->GetGameUserSettings()?GEngine->GetGameUserSettings()->GetOverallScalabilityLevel():-1;
    const FString Row=FString::Printf(TEXT("%02d.png,%.2f,%d,%d,%d,%.2f,%.3f,%d\n"),
        SurveyIndex,Hours,Width,Height,Samples.Num(),1000.*Samples.Num()/FMath::Max(.001,Total),
        Samples[FMath::CeilToInt(Samples.Num()*.95f)-1],Tier);
    if (!FFileHelper::SaveStringToFile(Row,*(SurveyDir/TEXT("frames.csv")),
        FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM,&IFileManager::Get(),FILEWRITE_Append))
    {
        UE_LOG(LogTemp,Error,TEXT("Survey CSV write failed: %s"),*SurveyDir);
        SurveyIndex=-1;
        FPlatformMisc::RequestExit(false);
        return;
    }
    SurveyStart=0;
    if (++SurveyIndex>=14)
    {
        UE_LOG(LogTemp,Display,TEXT("ValleySurvey complete: %s"),*SurveyDir);
        SurveyIndex=-1;
        FPlatformMisc::RequestExit(false);
    }
}
